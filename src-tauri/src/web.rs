// NILAPOR lewat browser: guru membuka link Sesi Online (LAN atau Cloudflare) di HP/laptop, lalu
// memakai tampilan guru yang sama dengan aplikasi. Isian langsung tersimpan ke data admin.
//
// Cara kerjanya:
// - Tampilan (hasil `nuxt generate`) disajikan dari aset yang tertanam di aplikasi ini.
// - Masuk = PIN sesi + username/password guru (sama seperti tarik data). Guru mendapat token dan
//   "ruang kerja": salinan SQLite berisi data miliknya saja (paket yang sama dengan tarik data).
//   SQL dari tampilan hanya dijalankan di ruang kerja itu, dijaga authorizer (tanpa ATTACH, PRAGMA,
//   DDL, VACUUM, load_extension), jadi tidak bisa menyentuh database admin atau berkas lain.
// - Setiap perubahan langsung diteruskan ke database admin lewat jalur yang memeriksa kepemilikan
//   kelas (`simpan_nilai_langsung`, `simpan_walas`, `simpan_ekskul`), sama seperti kiriman guru.
use crate::sesi::{self, ApiResult, Auth, Guru};
use crate::{db, dapodik};
use axum::{
	body::Body,
	extract::State,
	http::{header, HeaderMap, StatusCode, Uri},
	response::Response,
	routing::post,
	Json, Router,
};
use rusqlite::hooks::{AuthAction, AuthContext, Authorization};
use rusqlite::limits::Limit;
use rusqlite::Connection;
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

pub struct WebGuru {
	username: String,
	guru: Guru,
	ruang: Arc<Mutex<Connection>>,
}

// token → guru yang sedang masuk lewat browser. Kosong lagi saat sesi ditutup.
#[derive(Default)]
pub struct WebState(pub Mutex<HashMap<String, Arc<WebGuru>>>);

pub fn rute(r: Router<AppHandle>) -> Router<AppHandle> {
	r.route("/api/web/masuk", post(masuk))
		.route("/api/web/keluar", post(keluar))
		.route("/api/web/paket", post(paket))
		.route("/api/web/db", post(sql))
		.route("/api/web/simpan-nilai", post(simpan_nilai))
		.route("/api/web/kirim", post(kirim))
		.route("/api/web/kirim-walas", post(kirim_walas))
		.route("/api/web/kirim-ekskul", post(kirim_ekskul))
		.fallback(aset)
}

pub fn tutup_semua(app: &AppHandle) {
	if let Some(s) = app.try_state::<WebState>() {
		s.0.lock().unwrap().clear();
	}
	// Ruang kerja hanya salinan kerja: dibuang saat sesi ditutup. Berkas yang masih terbuka oleh
	// permintaan yang sedang berjalan dibiarkan; akan ditimpa saat guru itu masuk lagi.
	if let Ok(dir) = dapodik::data_dir(app) {
		if let Ok(isi) = std::fs::read_dir(dir.join("web-guru")) {
			for b in isi.flatten() {
				let _ = std::fs::remove_file(b.path());
			}
		}
	}
}

fn token_baru() -> Result<String, String> {
	let mut b = [0u8; 32];
	getrandom::getrandom(&mut b).map_err(|e| e.to_string())?;
	Ok(b.iter().map(|x| format!("{x:02x}")).collect())
}

fn sesi_aktif(app: &AppHandle) -> bool {
	app.state::<sesi::SesiState>().0.lock().unwrap().is_some()
}

fn guru_dari(app: &AppHandle, headers: &HeaderMap) -> Result<Arc<WebGuru>, (StatusCode, Json<Value>)> {
	let token = headers.get("x-nilapor-token").and_then(|v| v.to_str().ok()).unwrap_or("");
	if token.is_empty() || !sesi_aktif(app) {
		return Err(sesi::fail(StatusCode::UNAUTHORIZED, "Sesi berakhir. Masuk lagi."));
	}
	app.state::<WebState>()
		.0
		.lock()
		.unwrap()
		.get(token)
		.cloned()
		.ok_or_else(|| sesi::fail(StatusCode::UNAUTHORIZED, "Sesi berakhir. Masuk lagi."))
}

// ===== Ruang kerja guru =====

fn berkas_ruang(dir: &Path, username: &str) -> PathBuf {
	// Nama berkas dari hex username: aman untuk semua karakter.
	let nama: String = username.trim().to_lowercase().bytes().map(|b| format!("{b:02x}")).collect();
	dir.join("web-guru").join(format!("{nama}.sqlite"))
}

// Penjaga SQL dari browser: hanya baca/tulis baris tabel. Struktur database, database lain, dan
// berkas di laptop admin tidak bisa disentuh.
fn penjaga(ctx: AuthContext<'_>) -> Authorization {
	match ctx.action {
		AuthAction::Select
		| AuthAction::Read { .. }
		| AuthAction::Insert { .. }
		| AuthAction::Update { .. }
		| AuthAction::Delete { .. }
		| AuthAction::Transaction { .. }
		| AuthAction::Savepoint { .. }
		| AuthAction::Recursive => Authorization::Allow,
		AuthAction::Function { function_name } => {
			let f = function_name.to_ascii_lowercase();
			if f == "load_extension" || f.starts_with("sqlite_") || f == "fts3_tokenizer" {
				Authorization::Deny
			} else {
				Authorization::Allow
			}
		}
		_ => Authorization::Deny,
	}
}

// Satu permintaan SQL dari browser paling lama sekian; query yang berputar terus dihentikan supaya
// laptop admin tidak ikut berat. Data awal satu guru dimuat jauh di bawah batas ini.
const BATAS_SQL: std::time::Duration = std::time::Duration::from_secs(60);

fn dengan_batas<T>(conn: &Connection, f: impl FnOnce() -> Result<T, String>) -> Result<T, String> {
	let batas = std::time::Instant::now() + BATAS_SQL;
	conn.progress_handler(10_000, Some(move || std::time::Instant::now() > batas));
	let hasil = f();
	conn.progress_handler(0, None::<fn() -> bool>);
	hasil.map_err(|e| if e.contains("interrupted") { "Perintah terlalu lama dan dihentikan".into() } else { e })
}

fn pasang_penjaga(conn: &Connection) {
	conn.set_limit(Limit::SQLITE_LIMIT_ATTACHED, 0);
	conn.authorizer(Some(penjaga));
}

// VACUUM INTO menulis berkas; authorizer SQLite tidak punya kode untuknya, jadi ditolak di sini.
fn cek_sql(sql: &str) -> Result<(), String> {
	if sql.to_ascii_lowercase().split(|c: char| !c.is_ascii_alphanumeric() && c != '_').any(|w| w == "vacuum") {
		return Err("Perintah ini tidak diizinkan".into());
	}
	Ok(())
}

// Ruang kerja dibuat ulang setiap guru masuk (kecuali masih dipakai perangkat lain): data admin
// adalah sumber kebenaran, ruang kerja hanya salinan kerja.
fn siapkan_ruang(app: &AppHandle, username: &str, nama: &str, ptk_id: &str) -> Result<Arc<Mutex<Connection>>, String> {
	let dipakai = app
		.state::<WebState>()
		.0
		.lock()
		.unwrap()
		.values()
		.find(|g| g.username.eq_ignore_ascii_case(username.trim()))
		.map(|g| g.ruang.clone());
	if let Some(r) = dipakai {
		return Ok(r);
	}
	let berkas = berkas_ruang(&dapodik::data_dir(app).map_err(|e| e.to_string())?, username);
	std::fs::create_dir_all(berkas.parent().unwrap()).map_err(|e| e.to_string())?;
	for akhiran in ["", "-wal", "-shm", "-journal"] {
		let _ = std::fs::remove_file(PathBuf::from(format!("{}{akhiran}", berkas.display())));
	}
	let conn = Connection::open(&berkas).map_err(|e| e.to_string())?;
	db::siapkan(&conn)?;
	conn.execute_batch("DELETE FROM users;").map_err(|e| e.to_string())?;
	// Masuk lewat browser selalu diperiksa server, jadi ruang kerja tidak perlu (dan tidak boleh
	// membocorkan) hash password admin: diisi penanda yang tidak cocok dengan password apa pun.
	conn.execute(
		"INSERT INTO users (username, password_hash, nama, level, ptk_id, aktif) VALUES (?1, '!browser', ?2, 'guru', ?3, 1)",
		rusqlite::params![username.trim(), nama, ptk_id],
	)
	.map_err(|e| e.to_string())?;
	for (k, v) in [("mode", "guru"), ("guru_username", username.trim()), ("sync_jalur", "web")] {
		conn.execute(
			"INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
			[k, v],
		)
		.map_err(|e| e.to_string())?;
	}
	pasang_penjaga(&conn);
	Ok(Arc::new(Mutex::new(conn)))
}

async fn blocking<T: Send + 'static>(f: impl FnOnce() -> Result<T, String> + Send + 'static) -> Result<T, (StatusCode, Json<Value>)> {
	tokio::task::spawn_blocking(f)
		.await
		.map_err(|e| sesi::fail(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
		.map_err(|e| sesi::fail(StatusCode::UNPROCESSABLE_ENTITY, e))
}

fn paket_guru(app: &AppHandle, ptk_id: &str) -> Result<Value, String> {
	let state = app.state::<db::Db>();
	let conn = state.lock().unwrap();
	let sem = sesi::semester_aktif(&conn).ok_or("Admin belum menyusun pembelajaran rapor")?;
	sesi::build_paket(&conn, ptk_id, &sem)
}

// ===== Jalur =====

async fn masuk(State(app): State<AppHandle>, Json(a): Json<Auth>) -> ApiResult {
	let guru = sesi::auth(&app, &a).await?;
	let username = a.username.trim().to_string();
	let user_id: i64 = {
		let state = app.state::<db::Db>();
		let conn = state.lock().unwrap();
		conn.query_row("SELECT id FROM users WHERE username = ?1", [&username], |r| r.get(0))
			.map_err(|e| sesi::fail(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
	};
	let app2 = app.clone();
	let (u2, nama, ptk) = (username.clone(), guru.nama.clone(), guru.ptk_id.clone());
	let ruang = blocking(move || siapkan_ruang(&app2, &u2, &nama, &ptk)).await?;
	let app2 = app.clone();
	let ptk = guru.ptk_id.clone();
	let paket = blocking(move || paket_guru(&app2, &ptk)).await?;
	let user = {
		let conn = ruang.lock().unwrap();
		db::query(&conn, "SELECT id, username, nama, email, level, ptk_id, peserta_didik_id, aktif, last_login FROM users LIMIT 1", &[])
			.map_err(|e| sesi::fail(StatusCode::INTERNAL_SERVER_ERROR, e))?
			.into_iter()
			.next()
	};
	let token = token_baru().map_err(|e| sesi::fail(StatusCode::INTERNAL_SERVER_ERROR, e))?;
	sesi::catat(&app, &guru.nama, "masuk lewat browser", true, "");
	let jawab = json!({
		"token": token,
		"user": user,
		"adminUserId": user_id,
		"guru": { "nama": guru.nama, "username": username, "ptkId": guru.ptk_id },
		"paket": paket,
	});
	app.state::<WebState>().0.lock().unwrap().insert(token, Arc::new(WebGuru { username, guru, ruang }));
	Ok(Json(jawab))
}

async fn keluar(State(app): State<AppHandle>, headers: HeaderMap) -> ApiResult {
	if let Some(t) = headers.get("x-nilapor-token").and_then(|v| v.to_str().ok()) {
		app.state::<WebState>().0.lock().unwrap().remove(t);
	}
	Ok(Json(json!({ "ok": true })))
}

// Muat ulang data dari admin (dipakai tombol tarik ulang di tampilan guru).
async fn paket(State(app): State<AppHandle>, headers: HeaderMap) -> ApiResult {
	let g = guru_dari(&app, &headers)?;
	let app2 = app.clone();
	let ptk = g.guru.ptk_id.clone();
	let paket = blocking(move || paket_guru(&app2, &ptk)).await?;
	Ok(Json(json!({ "guru": { "nama": g.guru.nama, "username": g.username, "ptkId": g.guru.ptk_id }, "paket": paket })))
}

#[derive(Deserialize)]
struct SqlReq {
	op: String,
	#[serde(default)]
	sql: String,
	#[serde(default)]
	params: Vec<Value>,
	#[serde(default)]
	statements: Vec<db::Statement>,
}

async fn sql(State(app): State<AppHandle>, headers: HeaderMap, Json(req): Json<SqlReq>) -> ApiResult {
	let g = guru_dari(&app, &headers)?;
	blocking(move || {
		let mut conn = g.ruang.lock().unwrap();
		match req.op.as_str() {
			"query" => {
				cek_sql(&req.sql)?;
				dengan_batas(&conn, || db::query(&conn, &req.sql, &req.params).map(Value::from))
			}
			"execute" => {
				cek_sql(&req.sql)?;
				dengan_batas(&conn, || db::execute(&conn, &req.sql, &req.params).map(Value::from))
			}
			"batch" => {
				for s in &req.statements {
					cek_sql(&s.sql)?;
				}
				let batas = std::time::Instant::now() + BATAS_SQL;
				conn.progress_handler(10_000, Some(move || std::time::Instant::now() > batas));
				let hasil = db::batch(&mut conn, &req.statements).map(Value::from);
				conn.progress_handler(0, None::<fn() -> bool>);
				hasil
			}
			_ => Err("Perintah tidak dikenal".into()),
		}
	})
	.await
	.map(Json)
}

// Tulis ke database admin atas nama guru yang masuk. `ringkas` = simpan otomatis (log diringkas).
async fn tulis_admin<T: for<'de> Deserialize<'de> + Send + 'static>(
	app: AppHandle,
	headers: HeaderMap,
	body: Value,
	aksi: &'static str,
	ringkas: bool,
	f: fn(&mut Connection, &Guru, &T) -> Result<Value, String>,
) -> ApiResult {
	let g = guru_dari(&app, &headers)?;
	let req: T = serde_json::from_value(body).map_err(|e| sesi::fail(StatusCode::BAD_REQUEST, format!("Data tidak dikenal: {e}")))?;
	let app2 = app.clone();
	let g2 = g.clone();
	let hasil = tokio::task::spawn_blocking(move || {
		let state = app2.state::<db::Db>();
		let mut conn = state.lock().unwrap();
		f(&mut conn, &g2.guru, &req)
	})
	.await
	.map_err(|e| sesi::fail(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
	let catat = |ok: bool, detail: String| {
		if ringkas {
			sesi::catat_ringkas(&app, &g.guru.nama, aksi, ok, detail);
		} else {
			sesi::catat(&app, &g.guru.nama, aksi, ok, detail);
		}
	};
	match hasil {
		Ok(v) => {
			catat(true, String::new());
			Ok(Json(v))
		}
		Err(msg) => {
			catat(false, msg.clone());
			Err(sesi::fail(StatusCode::UNPROCESSABLE_ENTITY, msg))
		}
	}
}

async fn simpan_nilai(State(app): State<AppHandle>, headers: HeaderMap, Json(body): Json<Value>) -> ApiResult {
	tulis_admin::<sesi::KirimReq>(app, headers, body, "simpan nilai (browser)", true, sesi::simpan_nilai_langsung).await
}

async fn kirim(State(app): State<AppHandle>, headers: HeaderMap, Json(body): Json<Value>) -> ApiResult {
	tulis_admin::<sesi::KirimReq>(app, headers, body, "kirim & kunci nilai (browser)", false, sesi::simpan_kiriman).await
}

async fn kirim_walas(State(app): State<AppHandle>, headers: HeaderMap, Json(body): Json<Value>) -> ApiResult {
	tulis_admin::<sesi::KirimWalasReq>(app, headers, body, "simpan isian wali kelas (browser)", true, sesi::simpan_walas).await
}

async fn kirim_ekskul(State(app): State<AppHandle>, headers: HeaderMap, Json(body): Json<Value>) -> ApiResult {
	tulis_admin::<sesi::KirimEkskulReq>(app, headers, body, "simpan nilai ekskul (browser)", true, sesi::simpan_ekskul).await
}

// ===== Tampilan =====

fn jenis_berkas(path: &str) -> &'static str {
	match path.rsplit('.').next().unwrap_or("") {
		"html" => "text/html; charset=utf-8",
		"js" | "mjs" => "text/javascript; charset=utf-8",
		"css" => "text/css; charset=utf-8",
		"json" => "application/json",
		"svg" => "image/svg+xml",
		"png" => "image/png",
		"jpg" | "jpeg" => "image/jpeg",
		"ico" => "image/x-icon",
		"woff2" => "font/woff2",
		"woff" => "font/woff",
		"ttf" => "font/ttf",
		"webmanifest" => "application/manifest+json",
		"txt" => "text/plain; charset=utf-8",
		_ => "application/octet-stream",
	}
}

// Aset tampilan dari Tauri: tertanam di aplikasi saat build rilis; saat `tauri dev` Tauri membacanya
// dari folder frontendDist (hasil `bun run generate`). Path berisi `..`, `\\`, atau `:` ditolak dulu,
// karena pembaca mode dev Tauri tidak menyaringnya.
fn baca_aset(app: &AppHandle, path: &str) -> Option<(Vec<u8>, String, Option<String>)> {
	if path.contains('%') || path.split('/').any(|s| s == ".." || s.contains('\\') || s.contains(':')) {
		return None;
	}
	app.asset_resolver().get(path.to_string()).map(|a| (a.bytes, a.mime_type, a.csp_header))
}

async fn aset(State(app): State<AppHandle>, uri: Uri) -> Response {
	let path = uri.path();
	if path.starts_with("/api/") {
		return Response::builder()
			.status(StatusCode::NOT_FOUND)
			.header(header::CONTENT_TYPE, "application/json")
			.body(Body::from(r#"{"error":"Jalur tidak dikenal"}"#))
			.unwrap();
	}
	// Rute halaman (mis. /guru/nilai) tidak punya berkas: kirim index.html, router Nuxt yang menangani.
	let ada = path != "/" && path.rsplit('/').next().is_some_and(|n| n.contains('.'));
	let dicari = if ada { path } else { "/index.html" };
	let Some((bytes, mime, csp)) = baca_aset(&app, dicari) else {
		return Response::builder()
			.status(StatusCode::NOT_FOUND)
			.header(header::CONTENT_TYPE, "text/plain; charset=utf-8")
			.body(Body::from("Tidak ditemukan"))
			.unwrap();
	};
	let mut res = Response::builder()
		.header(header::CONTENT_TYPE, if mime.is_empty() { jenis_berkas(dicari).to_string() } else { mime })
		.header("x-content-type-options", "nosniff")
		.header("x-frame-options", "DENY")
		// Link sesi bisa memuat PIN (?pin=): jangan bocor ke situs lain lewat Referer.
		.header("referrer-policy", "no-referrer")
		.header(
			header::CACHE_CONTROL,
			if dicari.starts_with("/_nuxt/") { "public, max-age=31536000, immutable" } else { "no-cache" },
		);
	if let Some(c) = csp {
		res = res.header("content-security-policy", c);
	}
	res.body(Body::from(bytes)).unwrap()
}

#[cfg(test)]
mod tests {
	use super::*;

	fn ruang_uji() -> Connection {
		let conn = Connection::open_in_memory().unwrap();
		db::siapkan(&conn).unwrap();
		pasang_penjaga(&conn);
		conn
	}

	#[test]
	fn penjaga_mengizinkan_baca_tulis_baris() {
		let conn = ruang_uji();
		db::execute(&conn, "INSERT INTO settings (key, value) VALUES (?, ?)", &[json!("a"), json!("1")]).unwrap();
		let rows = db::query(&conn, "SELECT value FROM settings WHERE key = 'a'", &[]).unwrap();
		assert_eq!(rows[0]["value"], "1");
		db::query(&conn, "SELECT value FROM json_each('[1,2]')", &[]).unwrap();
		db::execute(&conn, "DELETE FROM settings WHERE key = 'a'", &[]).unwrap();
	}

	#[test]
	fn penjaga_menolak_jalan_keluar() {
		let conn = ruang_uji();
		for sql in [
			"ATTACH DATABASE 'x.sqlite' AS x",
			"PRAGMA writable_schema = 1",
			"CREATE TABLE t (a)",
			"DROP TABLE settings",
			"ALTER TABLE settings ADD COLUMN x",
			"CREATE TRIGGER t AFTER INSERT ON settings BEGIN DELETE FROM settings; END",
			"SELECT load_extension('x')",
		] {
			assert!(db::execute(&conn, sql, &[]).is_err() && db::query(&conn, sql, &[]).is_err(), "harus ditolak: {sql}");
		}
		assert!(cek_sql("VACUUM INTO 'C:/x.sqlite'").is_err());
		assert!(cek_sql("vacuum").is_err());
		assert!(cek_sql("SELECT vacuumed FROM t").is_ok());
	}

	#[test]
	fn query_berputar_dihentikan() {
		let conn = ruang_uji();
		let mulai = std::time::Instant::now();
		let batas = mulai + std::time::Duration::from_millis(300);
		conn.progress_handler(10_000, Some(move || std::time::Instant::now() > batas));
		let r = db::query(&conn, "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT count(*) FROM n", &[]);
		assert!(r.is_err() && mulai.elapsed() < std::time::Duration::from_secs(5));
		conn.progress_handler(0, None::<fn() -> bool>);
		assert!(dengan_batas(&conn, || db::query(&conn, "SELECT 1 a", &[])).is_ok());
	}

	#[test]
	fn nama_berkas_ruang_aman() {
		let p = berkas_ruang(Path::new("D"), "../../etc/Guru");
		let nama = p.file_name().unwrap().to_str().unwrap();
		let inti = nama.strip_suffix(".sqlite").unwrap();
		assert!(!inti.is_empty() && inti.chars().all(|c| c.is_ascii_hexdigit()));
		assert_eq!(p.parent().unwrap().file_name().unwrap(), "web-guru");
	}
}
