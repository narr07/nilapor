// Sinkron lewat Google Drive: jalur tanpa server untuk sekolah yang laptop adminnya tidak bisa
// standby. Drive hanya jadi "kotak titipan" berisi file terenkripsi:
//
// 1. Admin membuat Paket Guru (satu file .nilapor) lalu mengunggahnya ke folder Drive publik.
//    Lapisan luar dikunci Kode Paket (dibagikan admin lewat jalur lain). Di dalamnya, data tiap
//    guru dikunci lagi dengan kunci dari hash password guru itu, jadi guru A tidak bisa membuka
//    data guru B walau sama-sama tahu Kode Paket.
// 2. Guru menempelkan link Drive + Kode Paket + username/password → data ditarik seperti Sesi Online.
// 3. Guru membuat File Kiriman (dikunci dengan kunci yang sama) dan mengunggahnya sendiri ke
//    folder Kiriman. File itu sekaligus bukti asal: hanya pemilik password (dan admin) yang bisa
//    membuatnya, jadi file palsu atau yang diubah orang lain di folder publik ditolak.
// 4. Admin menarik semua kiriman dari folder, melihat pratinjau, lalu menerapkannya dengan aturan
//    yang sama dengan Sesi Online (hanya mapel miliknya, yang terkunci ditolak).
use crate::{db, sesi};
use aes_gcm::{aead::{Aead, Payload}, Aes256Gcm, KeyInit, Nonce};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Manager};

const FORMAT: &str = "nilapor-drive";
const VERSI: u32 = 1;
const PUTARAN_KODE: u32 = 200_000;
const NAMA_PAKET: &str = "NILAPOR Paket Guru.nilapor";

// Kiriman yang sudah dibuka tapi belum diterapkan admin (id file → isi).
#[derive(Default)]
pub struct DriveState(Mutex<HashMap<String, Tertunda>>);

struct Tertunda {
	username: String,
	jenis: String,
	target: String,
	dibuat: String,
	body: Value,
}

#[derive(Serialize, Deserialize)]
struct Berkas {
	format: String,
	v: u32,
	jenis: String,
	dibuat: String,
	salt: String,
	data: String,
}

// ===== Kripto =====

fn acak<const N: usize>() -> [u8; N] {
	let mut b = [0u8; N];
	getrandom::getrandom(&mut b).expect("generator acak OS tidak tersedia");
	b
}

// Kode Paket opsional. Tanpa kode, lapisan luar memakai kunci tetap (bisa dibuka siapa saja yang
// punya file), dan data tiap guru hanya dilindungi password guru itu.
const TANPA_KODE: &str = "NILAPORTANPAKODE";

pub fn normalisasi_kode(kode: &str) -> String {
	let k: String = kode.chars().filter(|c| c.is_ascii_alphanumeric()).map(|c| c.to_ascii_uppercase()).collect();
	if k.is_empty() { TANPA_KODE.into() } else { k }
}

fn kunci_kode(kode: &str, salt: &[u8]) -> [u8; 32] {
	let mut out = [0u8; 32];
	pbkdf2::pbkdf2_hmac::<Sha256>(normalisasi_kode(kode).as_bytes(), salt, PUTARAN_KODE, &mut out);
	out
}

fn segel(key: &[u8; 32], aad: &str, data: &[u8]) -> Vec<u8> {
	let c = Aes256Gcm::new_from_slice(key).expect("panjang kunci 32");
	let n = acak::<12>();
	let mut out = n.to_vec();
	out.extend(c.encrypt(Nonce::from_slice(&n), Payload { msg: data, aad: aad.as_bytes() }).expect("enkripsi gagal"));
	out
}

fn buka(key: &[u8; 32], aad: &str, data: &[u8]) -> Option<Vec<u8>> {
	if data.len() < 12 + 16 {
		return None;
	}
	let c = Aes256Gcm::new_from_slice(key).ok()?;
	c.decrypt(Nonce::from_slice(&data[..12]), Payload { msg: &data[12..], aad: aad.as_bytes() }).ok()
}

fn kemas(v: &Value) -> Vec<u8> {
	let mut z = flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::default());
	z.write_all(&serde_json::to_vec(v).unwrap_or_default()).expect("kompres");
	z.finish().expect("kompres")
}

fn bongkar(b: &[u8]) -> Result<Value, String> {
	let mut s = Vec::new();
	flate2::read::GzDecoder::new(b).read_to_end(&mut s).map_err(|_| "Isi file rusak".to_string())?;
	serde_json::from_slice(&s).map_err(|_| "Isi file rusak".to_string())
}

fn hex(b: &[u8]) -> String {
	b.iter().map(|x| format!("{x:02x}")).collect()
}

// Kunci per guru dari hash bcrypt password-nya: admin punya hash-nya, guru bisa menghitungnya
// ulang dari password + salt. Guru lain tidak punya keduanya.
fn kunci_guru(hash: &str) -> Option<[u8; 32]> {
	if hash.len() != 60 || !hash.starts_with("$2") {
		return None;
	}
	let mut h = Sha256::new();
	h.update(format!("nilapor-drive-v1|{}|{}", &hash[7..29], &hash[29..]));
	Some(h.finalize().into())
}

fn hash_dari_password(bsalt: &str, password: &str) -> Result<String, String> {
	let rusak = || "Data akun di paket rusak. Minta admin membuat paket ulang.".to_string();
	if bsalt.len() != 29 {
		return Err(rusak());
	}
	let cost: u32 = bsalt[4..6].parse().map_err(|_| rusak())?;
	let salt: [u8; 16] = bcrypt::BASE_64.decode(&bsalt[7..29]).ok().and_then(|v| v.try_into().ok()).ok_or_else(rusak)?;
	let parts = bcrypt::hash_with_salt(password, cost, salt).map_err(|e| e.to_string())?;
	let full = parts.format_for_version(bcrypt::Version::TwoB);
	Ok(format!("{}{}", bsalt, &full[29..]))
}

fn cek_kunci(k: &[u8; 32]) -> String {
	let mut h = Sha256::new();
	h.update(k);
	h.update(b"cek");
	hex(&h.finalize())
}

fn aad_luar(jenis: &str, dibuat: &str) -> String {
	format!("{FORMAT}|{VERSI}|{jenis}|{dibuat}")
}

fn bungkus(kode: &str, jenis: &str, dibuat: &str, isi: &Value) -> Vec<u8> {
	let salt = acak::<16>();
	let key = kunci_kode(kode, &salt);
	let b = Berkas {
		format: FORMAT.into(),
		v: VERSI,
		jenis: jenis.into(),
		dibuat: dibuat.into(),
		salt: B64.encode(salt),
		data: B64.encode(segel(&key, &aad_luar(jenis, dibuat), &kemas(isi))),
	};
	serde_json::to_vec(&b).unwrap_or_default()
}

fn baca_berkas(bytes: &[u8]) -> Result<Berkas, String> {
	let b: Berkas = serde_json::from_slice(bytes).map_err(|_| "Bukan file NILAPOR (atau file rusak)".to_string())?;
	if b.format != FORMAT {
		return Err("Bukan file NILAPOR".into());
	}
	if b.v > VERSI {
		return Err("File dibuat NILAPOR versi lebih baru. Perbarui aplikasi dulu.".into());
	}
	Ok(b)
}

fn buka_berkas(kode: &str, b: &Berkas) -> Result<Value, String> {
	let salt = B64.decode(&b.salt).map_err(|_| "File rusak".to_string())?;
	let data = B64.decode(&b.data).map_err(|_| "File rusak".to_string())?;
	let key = kunci_kode(kode, &salt);
	let isi = buka(&key, &aad_luar(&b.jenis, &b.dibuat), &data).ok_or_else(|| {
		if normalisasi_kode(kode) == TANPA_KODE {
			"File ini dikunci Kode Paket. Minta kodenya ke admin.".to_string()
		} else {
			"Kode Paket salah (atau admin tidak memakai kode: kosongkan), atau file sudah diubah orang lain".to_string()
		}
	})?;
	bongkar(&isi)
}

// ===== Google Drive (tanpa login: hanya file/folder yang dibagikan "Siapa saja yang memiliki link") =====

enum Tautan {
	File(String),
	Folder(String),
}

fn ambil_id(s: &str) -> Option<String> {
	let id: String = s.chars().take_while(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_').collect();
	(id.len() >= 10).then_some(id)
}

fn baca_tautan(url: &str) -> Result<Tautan, String> {
	let u = url.trim();
	if !u.contains("drive.google.com") && !u.contains("docs.google.com") {
		return Err("Itu bukan link Google Drive".into());
	}
	if let Some(i) = u.find("/folders/") {
		return ambil_id(&u[i + 9..]).map(Tautan::Folder).ok_or_else(|| "Link folder tidak lengkap".into());
	}
	if let Some(i) = u.find("/d/") {
		return ambil_id(&u[i + 3..]).map(Tautan::File).ok_or_else(|| "Link file tidak lengkap".into());
	}
	if let Some(i) = u.find("id=") {
		return ambil_id(&u[i + 3..]).map(Tautan::File).ok_or_else(|| "Link tidak lengkap".into());
	}
	Err("Link Drive tidak dikenali. Salin lewat tombol Bagikan → Salin link.".into())
}

fn klien() -> Result<reqwest::Client, String> {
	reqwest::Client::builder().timeout(Duration::from_secs(90)).build().map_err(|e| e.to_string())
}

fn gagal_jaringan(e: reqwest::Error) -> String {
	if e.is_connect() || e.is_timeout() {
		"Tidak bisa menghubungi Google Drive. Periksa koneksi internet.".into()
	} else {
		format!("Gagal menghubungi Google Drive: {e}")
	}
}

async fn unduh(id: &str) -> Result<Vec<u8>, String> {
	let url = format!("https://drive.usercontent.google.com/download?id={id}&export=download&confirm=t");
	let res = klien()?.get(url).send().await.map_err(gagal_jaringan)?;
	if !res.status().is_success() {
		return Err(format!("File Drive tidak bisa diunduh (HTTP {}). Pastikan dibagikan \"Siapa saja yang memiliki link\".", res.status().as_u16()));
	}
	let b = res.bytes().await.map_err(gagal_jaringan)?.to_vec();
	if b.first() == Some(&b'<') {
		return Err("File Drive belum dibagikan \"Siapa saja yang memiliki link\", atau link salah.".into());
	}
	Ok(b)
}

fn html_teks(s: &str) -> String {
	s.replace("&amp;", "&").replace("&#39;", "'").replace("&quot;", "\"").replace("&lt;", "<").replace("&gt;", ">")
}

struct Entri {
	id: String,
	nama: String,
	folder: bool,
}

// Daftar isi folder publik lewat tampilan sematan Drive (tanpa API key).
async fn isi_folder(id: &str) -> Result<Vec<Entri>, String> {
	let url = format!("https://drive.google.com/embeddedfolderview?id={id}");
	let res = klien()?.get(url).send().await.map_err(gagal_jaringan)?;
	if !res.status().is_success() {
		return Err("Folder Drive tidak bisa dibuka. Pastikan dibagikan \"Siapa saja yang memiliki link\".".into());
	}
	Ok(baca_isi_folder(&res.text().await.map_err(gagal_jaringan)?))
}

fn baca_isi_folder(html: &str) -> Vec<Entri> {
	let mut out = Vec::new();
	let mut rest = html;
	while let Some(i) = rest.find("id=\"entry-") {
		rest = &rest[i + 10..];
		let Some(id) = ambil_id(rest) else { continue };
		let potong = rest.find("id=\"entry-").unwrap_or(rest.len());
		let blok = &rest[..potong];
		let nama = blok
			.find("flip-entry-title\">")
			.map(|j| &blok[j + 18..])
			.and_then(|t| t.find('<').map(|k| html_teks(&t[..k]).trim().to_string()))
			.unwrap_or_default();
		let kecil = nama.to_lowercase();
		// Subfolder ditautkan ke /folders/; nama tanpa ekstensi juga dianggap folder kalau namanya Paket/Kiriman.
		let folder = blok.contains("/folders/") || (!kecil.contains('.') && (kecil.contains("paket") || kecil.contains("kiriman")));
		out.push(Entri { id, nama, folder });
	}
	out
}

fn link_folder(id: &str) -> String {
	format!("https://drive.google.com/drive/folders/{id}")
}

// ===== Penghubung Apps Script (opsional) =====
// Drive menolak unggahan tanpa login. Admin memasang skrip kecil di akunnya (Aplikasi web, akses
// "Siapa saja"); skrip itu yang menyimpan file ke folder NILAPOR atas nama admin. Isi file tetap
// terenkripsi, dan hanya admin (dengan token) yang boleh mengganti paket.

fn is_relay(url: &str) -> bool {
	url.trim().starts_with("https://script.google.com/macros/")
}

async fn relay(url: &str, body: Value) -> Result<Value, String> {
	if !is_relay(url) {
		return Err("Link penghubung harus https://script.google.com/macros/…/exec".into());
	}
	let res = klien()?.post(url.trim()).json(&body).send().await.map_err(gagal_jaringan)?;
	let teks = res.text().await.map_err(gagal_jaringan)?;
	let v: Value = serde_json::from_str(&teks)
		.map_err(|_| "Penghubung Apps Script tidak menjawab dengan benar. Pastikan di-deploy sebagai Aplikasi web dengan akses \"Siapa saja\".".to_string())?;
	if let Some(e) = v["error"].as_str() {
		return Err(format!("Penghubung Drive: {e}"));
	}
	Ok(v)
}

async fn unduh_relay(url: &str, cari: &str) -> Result<Vec<(String, Vec<u8>)>, String> {
	let daftar = relay(url, json!({ "aksi": "daftar", "jenis": cari })).await?;
	let mut out = Vec::new();
	for f in daftar["file"].as_array().into_iter().flatten() {
		let r = relay(url, json!({ "aksi": "ambil", "id": f["id"] })).await?;
		let b = B64.decode(r["data"].as_str().unwrap_or_default()).map_err(|_| "File dari penghubung rusak".to_string())?;
		out.push((f["nama"].as_str().unwrap_or_default().to_string(), b));
	}
	Ok(out)
}

#[tauri::command]
pub async fn drive_relay_info(url: String, token: Option<String>) -> Result<Value, String> {
	relay(&url, json!({ "aksi": "info", "token": token.unwrap_or_default() })).await
}

// Unggah file .nilapor dari folder Downloads lewat penghubung (paket: butuh token admin).
#[tauri::command]
pub async fn drive_unggah(app: AppHandle, url: String, path: String, jenis: String, token: Option<String>) -> Result<Value, String> {
	let dir = app.path().download_dir().map_err(|e| e.to_string())?;
	let p = std::path::PathBuf::from(&path);
	let nama = p.file_name().and_then(|n| n.to_str()).unwrap_or_default().to_string();
	if !p.starts_with(&dir) || !nama.to_lowercase().ends_with(".nilapor") {
		return Err("Yang bisa diunggah hanya file .nilapor di folder Downloads".into());
	}
	let bytes = std::fs::read(&p).map_err(|e| format!("Gagal membaca file: {e}"))?;
	baca_berkas(&bytes)?;
	relay(&url, json!({ "aksi": "unggah", "jenis": jenis, "nama": nama, "data": B64.encode(&bytes), "token": token.unwrap_or_default() })).await
}

// Semua file .nilapor dari sebuah link: penghubung Apps Script, file tunggal, atau isi folder
// ditambah subfolder yang namanya memuat `cari` ("paket"/"kiriman"). Jadi cukup satu link induk.
async fn unduh_semua(url: &str, cari: &str) -> Result<Vec<(String, Vec<u8>)>, String> {
	if is_relay(url) {
		return unduh_relay(url, cari).await;
	}
	match baca_tautan(url)? {
		Tautan::File(id) => Ok(vec![(String::new(), unduh(&id).await?)]),
		Tautan::Folder(id) => {
			let mut file = Vec::new();
			for e in isi_folder(&id).await? {
				if e.folder && e.nama.to_lowercase().contains(cari) {
					file.extend(isi_folder(&e.id).await?.into_iter().filter(|x| !x.folder));
				} else if !e.folder {
					file.push(e);
				}
			}
			let mut out = Vec::new();
			for e in file.into_iter().filter(|e| e.nama.to_lowercase().ends_with(".nilapor")) {
				out.push((e.nama, unduh(&e.id).await?));
			}
			Ok(out)
		}
	}
}

// Admin menempel satu link folder induk → cari subfolder Paket & Kiriman di dalamnya.
// Tanpa subfolder = satu folder untuk keduanya.
#[tauri::command]
pub async fn drive_baca_folder(url: String) -> Result<Value, String> {
	let Tautan::Folder(id) = baca_tautan(&url)? else {
		return Err("Itu link file. Pakai link folder (Bagikan → Salin link pada foldernya).".into());
	};
	let isi = isi_folder(&id).await?;
	let sub = |kata: &str| isi.iter().find(|e| e.folder && e.nama.to_lowercase().contains(kata));
	let (paket, kiriman) = (sub("paket"), sub("kiriman"));
	let induk = link_folder(&id);
	Ok(json!({
		"susunan": if paket.is_some() && kiriman.is_some() { "dua" } else { "satu" },
		"paketUrl": paket.map(|e| link_folder(&e.id)).unwrap_or_else(|| induk.clone()),
		"kirimanUrl": kiriman.map(|e| link_folder(&e.id)).unwrap_or_else(|| induk.clone()),
		"paketNama": paket.map(|e| e.nama.clone()),
		"kirimanNama": kiriman.map(|e| e.nama.clone()),
	}))
}

#[tauri::command]
pub fn drive_buka_folder(url: String) -> Result<(), String> {
	let u = url.trim();
	// Dibuka lewat explorer tanpa shell; tetap tolak spasi/kutip supaya tidak jadi argumen lain.
	let boleh = u.starts_with("https://drive.google.com/") || u.starts_with("https://script.google.com/");
	if !boleh || u.chars().any(|c| c.is_whitespace() || c == '"') {
		return Err("Yang bisa dibuka hanya link Google Drive atau Apps Script".into());
	}
	crate::cmds::open_in_explorer(std::path::Path::new(u))
}

fn simpan_downloads(app: &AppHandle, nama: &str, bytes: &[u8], timpa: bool) -> Result<String, String> {
	if timpa {
		let dir = app.path().download_dir().map_err(|e| format!("Folder Downloads tidak ditemukan: {e}"))?;
		std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
		let dest = dir.join(nama);
		std::fs::write(&dest, bytes).map_err(|e| format!("Gagal menyimpan file: {e}"))?;
		return Ok(dest.to_string_lossy().into_owned());
	}
	crate::cmds::save_to_downloads(app.clone(), nama.into(), bytes.to_vec())
}

// ===== Admin: buat Paket Guru =====

// Isi paket (sebelum dibungkus Kode Paket) + daftar (nama, username, hash) guru yang ikut.
type AkunPaket = Vec<(String, String, String)>;
fn susun_paket(conn: &rusqlite::Connection, dibuat: &str, kiriman_url: &str, relay_url: &str) -> Result<(Value, AkunPaket), String> {
	let sem = sesi::semester_aktif(conn).ok_or("Susun pembelajaran rapor dulu sebelum membuat paket")?;
	let (sekolah_id, sekolah): (String, String) = conn
		.query_row("SELECT sekolah_id, nama FROM sekolah LIMIT 1", [], |r| Ok((r.get(0)?, r.get(1)?)))
		.map_err(|_| "Data sekolah belum ada. Sinkron Dapodik dulu.".to_string())?;
	let akun = db::query(conn, "SELECT username, nama, ptk_id, password_hash FROM users WHERE level = 'guru' AND aktif = 1 AND ptk_id IS NOT NULL ORDER BY nama", &[])?;
	let mut guru = Vec::new();
	let mut lewati = Vec::new();
	let mut ikut = Vec::new();
	for a in &akun {
		let s = |k: &str| a.get(k).and_then(Value::as_str).unwrap_or_default().to_string();
		let (username, nama, ptk_id, hash) = (s("username"), s("nama"), s("ptk_id"), s("password_hash"));
		let Some(k) = kunci_guru(&hash) else {
			lewati.push(format!("{nama} (belum punya password)"));
			continue;
		};
		let paket = sesi::build_paket(conn, &ptk_id, &sem)?;
		let isi_guru = json!({ "guru": { "nama": nama, "username": username, "ptkId": ptk_id }, "paket": paket });
		guru.push(json!({ "username": username, "bsalt": &hash[..29], "data": B64.encode(segel(&k, &format!("paket|{username}"), &kemas(&isi_guru))) }));
		ikut.push((nama, username, hash));
	}
	if guru.is_empty() {
		return Err(if lewati.is_empty() {
			"Belum ada akun guru aktif yang terhubung dengan data guru Dapodik".into()
		} else {
			format!("Tidak ada guru yang bisa dimasukkan: {}", lewati.join(", "))
		});
	}
	let isi = json!({ "sekolah": sekolah, "sekolahId": sekolah_id, "semesterId": sem, "dibuat": dibuat, "kirimanUrl": kiriman_url.trim(), "relayUrl": relay_url.trim(), "guru": guru, "lewati": lewati });
	Ok((isi, ikut))
}

// Password yang mudah ditebak: pilihan "guru sederhana", password bawaan guru (tercantum di panduan
// e-Rapor, jadi diketahui umum), angka urut, atau sama dengan username.
fn password_lemah(conn: &rusqlite::Connection) -> Result<Vec<(String, String)>, String> {
	let akun = db::query(conn, "SELECT username, nama, password_hash FROM users WHERE level = 'guru' AND aktif = 1 AND ptk_id IS NOT NULL", &[])?;
	Ok(akun
		.iter()
		.filter_map(|a| {
			let s = |k: &str| a.get(k).and_then(Value::as_str).unwrap_or_default().to_string();
			let (u, n, h) = (s("username"), s("nama"), s("password_hash"));
			["guru", "@dikdasmen123456*", "12345678", "123456", "password", u.as_str()].iter().any(|p| db::verify_password(p, &h)).then_some((u, n))
		})
		.collect())
}

#[tauri::command]
pub async fn drive_buat_paket(app: AppHandle, kode: String, kiriman_url: String, relay_url: Option<String>) -> Result<Value, String> {
	let relay_url = relay_url.unwrap_or_default();
	let pakai_kode = normalisasi_kode(&kode) != TANPA_KODE;
	if pakai_kode && normalisasi_kode(&kode).len() < 8 {
		return Err("Kode Paket minimal 8 huruf/angka (atau kosongkan untuk tanpa kode)".into());
	}
	let app2 = app.clone();
	tokio::task::spawn_blocking(move || {
		let dibuat = sesi::now();
		let state = app2.state::<db::Db>();
		let conn = state.lock().unwrap();
		// Password lemah hanya diingatkan, guru tetap ikut paket (keputusan sekolah).
		let lemah = password_lemah(&conn)?;
		let (isi, ikut) = susun_paket(&conn, &dibuat, &kiriman_url, &relay_url)?;
		drop(conn);
		let bytes = bungkus(&kode, "paket", &dibuat, &isi);
		let path = simpan_downloads(&app2, NAMA_PAKET, &bytes, true)?;
		Ok(json!({
			"path": path,
			"guru": ikut.len(),
			"lewati": isi["lewati"],
			"lemah": lemah.iter().map(|(_, n)| n.clone()).collect::<Vec<_>>(),
			"pakaiKode": pakai_kode,
			"dibuat": dibuat,
			"ukuran": bytes.len(),
		}))
	})
	.await
	.map_err(|e| e.to_string())?
}

// ===== Guru: tarik paket =====

// Isi paket untuk satu guru: cari akunnya, buka dengan kunci dari password-nya.
fn buka_paket_guru(kode: &str, b: &Berkas, username: &str, password: &str) -> Result<Value, String> {
	if b.jenis != "paket" {
		return Err("Ini File Kiriman guru, bukan Paket Guru dari admin".into());
	}
	let isi = buka_berkas(kode, b)?;
	let user = username.trim().to_lowercase();
	let entri = isi["guru"]
		.as_array()
		.and_then(|g| g.iter().find(|x| x["username"].as_str().map(str::to_lowercase).as_deref() == Some(user.as_str())))
		.ok_or("Username Anda tidak ada di paket ini. Minta admin membuat paket ulang setelah akun Anda dibuat/diaktifkan.")?;
	let uname = entri["username"].as_str().unwrap_or_default();
	let bsalt = entri["bsalt"].as_str().unwrap_or_default();
	let data = B64.decode(entri["data"].as_str().unwrap_or_default()).map_err(|_| "Paket rusak".to_string())?;
	let k = kunci_guru(&hash_dari_password(bsalt, password)?).ok_or("Paket rusak")?;
	let inner = buka(&k, &format!("paket|{uname}"), &data).ok_or("Password salah. Kalau password baru saja diganti, minta admin membuat paket ulang.")?;
	let inner = bongkar(&inner)?;
	Ok(json!({
		"guru": inner["guru"],
		"paket": inner["paket"],
		"sekolah": isi["sekolah"],
		"dibuat": isi["dibuat"],
		"kirimanUrl": isi["kirimanUrl"],
		"relayUrl": isi["relayUrl"],
		"bsalt": bsalt,
		"cek": cek_kunci(&k),
	}))
}

#[tauri::command]
pub async fn drive_buka_paket(url: Option<String>, bytes: Option<Vec<u8>>, kode: String, username: String, password: String) -> Result<Value, String> {
	let berkas: Vec<Berkas> = match (bytes, url) {
		(Some(b), _) => vec![baca_berkas(&b)?],
		(None, Some(u)) => {
			let semua = unduh_semua(&u, "paket").await?;
			if semua.is_empty() {
				return Err("Folder Drive itu belum berisi file paket (.nilapor)".into());
			}
			let mut ok = Vec::new();
			let mut err = None;
			for (_, b) in semua {
				match baca_berkas(&b) {
					Ok(x) if x.jenis == "paket" => ok.push(x),
					Ok(_) => {}
					Err(e) => err = Some(e),
				}
			}
			if ok.is_empty() {
				return Err(err.unwrap_or_else(|| "Tidak ada Paket Guru di link itu".into()));
			}
			ok
		}
		_ => return Err("Isi link Drive atau pilih file paket".into()),
	};
	// Beberapa paket → coba dari yang terbaru. Paket "palsu" buatan orang lain yang tahu Kode Paket
	// tidak bisa berisi data guru lain, jadi dilewati dan paket asli admin tetap terpakai.
	let mut berkas = berkas;
	berkas.sort_by(|a, b| b.dibuat.cmp(&a.dibuat));
	tokio::task::spawn_blocking(move || {
		let mut galat = None;
		for b in &berkas {
			match buka_paket_guru(&kode, b, &username, &password) {
				Ok(v) => return Ok(v),
				Err(e) => {
					galat.get_or_insert(e);
				}
			}
		}
		Err(galat.unwrap_or_else(|| "Tidak ada paket".into()))
	})
	.await
	.map_err(|e| e.to_string())?
}

// ===== Guru: buat File Kiriman =====

#[allow(clippy::too_many_arguments)]
fn buat_kiriman(kode: &str, bsalt: &str, cek: &str, username: &str, password: &str, jenis: &str, body: &Value, dibuat: &str) -> Result<Vec<u8>, String> {
	let k = kunci_guru(&hash_dari_password(bsalt, password)?).ok_or("Data akun rusak. Tarik data ulang.")?;
	if cek_kunci(&k) != cek {
		return Err("Password salah".into());
	}
	let username = username.trim();
	let isi = json!({
		"username": username,
		"jenis": jenis,
		"dibuat": dibuat,
		"data": B64.encode(segel(&k, &format!("kiriman|{username}|{jenis}|{dibuat}"), &kemas(body))),
	});
	Ok(bungkus(kode, "kiriman", dibuat, &isi))
}

#[tauri::command]
#[allow(clippy::too_many_arguments)] // argumen command Tauri = isian form guru
pub async fn drive_buat_kiriman(
	app: AppHandle,
	kode: String,
	bsalt: String,
	cek: String,
	username: String,
	password: String,
	jenis: String,
	body: Value,
) -> Result<Value, String> {
	let label = match jenis.as_str() {
		"kirim" => "Nilai",
		"kirim-walas" => "Wali Kelas",
		"kirim-ekskul" => "Ekskul",
		_ => return Err("Jenis kiriman tidak dikenal".into()),
	};
	tokio::task::spawn_blocking(move || {
		let dibuat = sesi::now();
		let bytes = buat_kiriman(&kode, &bsalt, &cek, &username, &password, &jenis, &body, &dibuat)?;
		let stempel: String = dibuat.chars().filter(|c| c.is_ascii_digit()).collect();
		let path = simpan_downloads(&app, &format!("NILAPOR Kiriman {label} {stempel}.nilapor"), &bytes, false)?;
		Ok(json!({ "path": path, "waktu": dibuat }))
	})
	.await
	.map_err(|e| e.to_string())?
}

// ===== Admin: periksa & terapkan kiriman =====

fn target_kiriman(jenis: &str, body: &Value) -> String {
	if jenis == "kirim" {
		let mut ids: Vec<i64> = body["pembelajaran_ids"].as_array().map(|a| a.iter().filter_map(Value::as_i64).collect()).unwrap_or_default();
		ids.sort_unstable();
		ids.iter().map(i64::to_string).collect::<Vec<_>>().join(",")
	} else {
		body["rombongan_belajar_id"].as_str().unwrap_or_default().to_string()
	}
}

fn periksa_satu(conn: &rusqlite::Connection, kode: &str, bytes: &[u8]) -> Result<(String, Tertunda, Value), String> {
	let b = baca_berkas(bytes)?;
	if b.jenis != "kiriman" {
		return Err("paket".into());
	}
	let isi = buka_berkas(kode, &b)?;
	let s = |k: &str| isi[k].as_str().unwrap_or_default().to_string();
	let (username, jenis, dibuat) = (s("username"), s("jenis"), s("dibuat"));
	let akun: Option<(String, String)> = conn
		.query_row("SELECT password_hash, nama FROM users WHERE username = ?1 AND level = 'guru'", [&username], |r| Ok((r.get(0)?, r.get(1)?)))
		.ok();
	let (hash, nama) = akun.ok_or_else(|| format!("Akun \"{username}\" tidak ada di laptop admin"))?;
	let k = kunci_guru(&hash).ok_or("Akun guru belum punya password")?;
	let data = B64.decode(s("data")).map_err(|_| "File rusak".to_string())?;
	let body = buka(&k, &format!("kiriman|{username}|{jenis}|{dibuat}"), &data)
		.ok_or_else(|| format!("{nama}: tanda tangan tidak cocok. File palsu/diubah, atau password {nama} sudah diganti setelah ia tarik data (minta tarik ulang lalu kirim lagi)."))?;
	let body = bongkar(&body)?;
	let target = target_kiriman(&jenis, &body);
	let ringkas = match jenis.as_str() {
		"kirim" => {
			let ids = body["pembelajaran_ids"].as_array().map(Vec::len).unwrap_or(0);
			let mapel: Vec<String> = body["pembelajaran_ids"]
				.as_array()
				.into_iter()
				.flatten()
				.filter_map(Value::as_i64)
				.filter_map(|id| {
					conn.query_row(
						"SELECT m.singkat || ' ' || r.nama FROM pembelajaran_rapor pr JOIN mapel_rapor m ON m.kode = pr.kode_mapel JOIN rombel r USING (rombongan_belajar_id) WHERE pr.id = ?1",
						[id],
						|r| r.get::<_, String>(0),
					)
					.ok()
				})
				.collect();
			format!("Nilai {} mapel ({} nilai){}", ids, body["nilai"].as_array().map(Vec::len).unwrap_or(0), if mapel.is_empty() { String::new() } else { format!(": {}", mapel.join(", ")) })
		}
		_ => {
			let rombel: String = conn
				.query_row("SELECT nama FROM rombel WHERE rombongan_belajar_id = ?1", [&target], |r| r.get(0))
				.unwrap_or_else(|_| "?".into());
			let n = body["siswa"].as_array().map(Vec::len).unwrap_or(0);
			if jenis == "kirim-walas" { format!("Data wali kelas {rombel} ({n} siswa)") } else { format!("Nilai ekskul {rombel} ({n} siswa)") }
		}
	};
	let id = {
		let mut h = Sha256::new();
		h.update(bytes);
		hex(&h.finalize())[..24].to_string()
	};
	let sudah: bool = conn.query_row("SELECT 1 FROM drive_kiriman WHERE id = ?1", [&id], |_| Ok(())).is_ok();
	let lebih_baru: bool = conn
		.query_row(
			"SELECT 1 FROM drive_kiriman WHERE username = ?1 AND jenis = ?2 AND target = ?3 AND dibuat > ?4",
			rusqlite::params![username, jenis, target, dibuat],
			|_| Ok(()),
		)
		.is_ok();
	let status = if sudah { "sudah" } else if lebih_baru { "lama" } else { "baru" };
	let info = json!({ "id": id, "guru": nama, "username": username, "jenis": jenis, "dibuat": dibuat, "ringkasan": ringkas, "status": status });
	Ok((id, Tertunda { username, jenis, target, dibuat, body }, info))
}

#[tauri::command]
pub async fn drive_periksa_kiriman(app: AppHandle, kode: String, url: Option<String>, files: Option<Vec<(String, Vec<u8>)>>) -> Result<Vec<Value>, String> {
	let mut semua = files.unwrap_or_default();
	if let Some(u) = url.filter(|u| !u.trim().is_empty()) {
		semua.extend(unduh_semua(&u, "kiriman").await?);
	}
	let app2 = app.clone();
	tokio::task::spawn_blocking(move || {
		let state = app2.state::<db::Db>();
		let conn = state.lock().unwrap();
		let tunda = app2.state::<DriveState>();
		let mut tunda = tunda.0.lock().unwrap();
		tunda.clear();
		let mut out = Vec::new();
		let mut lihat = std::collections::HashSet::new();
		for (nama, bytes) in semua {
			match periksa_satu(&conn, &kode, &bytes) {
				Ok((id, t, info)) => {
					if lihat.insert(id.clone()) {
						tunda.insert(id, t);
						out.push(info);
					}
				}
				Err(e) if e == "paket" => {}
				Err(e) => out.push(json!({ "id": format!("gagal-{}", out.len()), "file": nama, "status": "gagal", "pesan": e })),
			}
		}
		out.sort_by(|a, b| a["dibuat"].as_str().cmp(&b["dibuat"].as_str()));
		Ok(out)
	})
	.await
	.map_err(|e| e.to_string())?
}

fn terapkan_satu(conn: &mut rusqlite::Connection, t: &Tertunda) -> Result<Value, String> {
	let (nama, ptk_id, aktif): (String, Option<String>, i64) = conn
		.query_row("SELECT nama, ptk_id, aktif FROM users WHERE username = ?1 AND level = 'guru'", [&t.username], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))
		.map_err(|_| "Akun guru tidak ditemukan".to_string())?;
	if aktif == 0 {
		return Err("Akun dinonaktifkan admin".into());
	}
	let guru = sesi::Guru { nama, ptk_id: ptk_id.ok_or("Akun belum terhubung dengan data guru Dapodik")? };
	let mut body = t.body.clone();
	if let Some(o) = body.as_object_mut() {
		o.insert("pin".into(), json!(""));
		o.insert("username".into(), json!(t.username));
		o.insert("password".into(), json!(""));
	}
	let salah = |e: serde_json::Error| format!("Isi kiriman tidak sesuai versi aplikasi admin: {e}");
	match t.jenis.as_str() {
		"kirim" => sesi::simpan_kiriman(conn, &guru, &serde_json::from_value(body).map_err(salah)?),
		"kirim-walas" => sesi::simpan_walas(conn, &guru, &serde_json::from_value(body).map_err(salah)?),
		"kirim-ekskul" => sesi::simpan_ekskul(conn, &guru, &serde_json::from_value(body).map_err(salah)?),
		_ => Err("Jenis kiriman tidak dikenal".into()),
	}
}

#[tauri::command]
pub async fn drive_terapkan(app: AppHandle, ids: Vec<String>) -> Result<Vec<Value>, String> {
	let app2 = app.clone();
	tokio::task::spawn_blocking(move || {
		let tunda = app2.state::<DriveState>();
		let mut daftar: Vec<(String, Tertunda)> = {
			let mut m = tunda.0.lock().unwrap();
			ids.iter().filter_map(|id| m.remove(id).map(|t| (id.clone(), t))).collect()
		};
		daftar.sort_by(|a, b| a.1.dibuat.cmp(&b.1.dibuat));
		let state = app2.state::<db::Db>();
		let mut conn = state.lock().unwrap();
		let mut out = Vec::new();
		for (id, t) in daftar {
			let hasil = terapkan_satu(&mut conn, &t);
			let (ok, pesan) = match &hasil {
				Ok(v) => (true, v.to_string()),
				Err(e) => (false, e.clone()),
			};
			if ok {
				let _ = conn.execute(
					"INSERT OR REPLACE INTO drive_kiriman (id, username, jenis, target, dibuat, diproses_at, hasil) VALUES (?1, ?2, ?3, ?4, ?5, datetime('now','localtime'), ?6)",
					rusqlite::params![id, t.username, t.jenis, t.target, t.dibuat, pesan],
				);
			}
			out.push(json!({ "id": id, "ok": ok, "pesan": if ok { Value::Null } else { Value::from(pesan) } }));
		}
		Ok(out)
	})
	.await
	.map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn kode_dan_kunci_guru_bolak_balik() {
		let hash = bcrypt::hash("rahasia-guru", 4).unwrap();
		let k_admin = kunci_guru(&hash).unwrap();
		let k_guru = kunci_guru(&hash_dari_password(&hash[..29], "rahasia-guru").unwrap()).unwrap();
		assert_eq!(k_admin, k_guru);
		let k_salah = kunci_guru(&hash_dari_password(&hash[..29], "salah").unwrap()).unwrap();
		assert_ne!(k_admin, k_salah);

		let isi = json!({ "a": 1, "teks": "nilai" });
		let b = bungkus("ABCD-EFGH-JKLM", "paket", "2026-12-13 20:00:00", &isi);
		let berkas = baca_berkas(&b).unwrap();
		assert_eq!(buka_berkas("abcd efgh jklm", &berkas).unwrap(), isi);
		assert!(buka_berkas("ABCD-EFGH-JKLN", &berkas).is_err());

		// Tanpa kode: hanya bisa dibuka tanpa kode juga.
		let t = baca_berkas(&bungkus("", "paket", "2026-12-13 20:00:00", &isi)).unwrap();
		assert_eq!(buka_berkas("  ", &t).unwrap(), isi);
		assert!(buka_berkas("", &berkas).unwrap_err().contains("dikunci Kode Paket"));

		// Metadata luar diubah (mis. tanggal) → ditolak.
		let mut palsu: Berkas = serde_json::from_slice(&b).unwrap();
		palsu.dibuat = "2027-01-01 00:00:00".into();
		assert!(buka_berkas("ABCD-EFGH-JKLM", &palsu).is_err());
	}

	// Jalur lengkap di salinan data asli: NILAPOR_TEST_DIR berisi admin/nilapor.sqlite.
	#[test]
	#[ignore]
	fn d_jalur_drive_lengkap() {
		let dir = std::path::PathBuf::from(std::env::var("NILAPOR_TEST_DIR").expect("set NILAPOR_TEST_DIR"));
		let mut conn = rusqlite::Connection::open(dir.join("admin").join("nilapor.sqlite")).unwrap();
		db::siapkan(&conn).unwrap();
		// Wali kelas pertama, password diset untuk uji.
		let (username, rombel): (String, String) = conn
			.query_row(
				"SELECT u.username, r.rombongan_belajar_id FROM users u JOIN rombel r ON r.ptk_id = u.ptk_id
				WHERE u.level = 'guru' AND u.aktif = 1 AND r.jenis_rombel = '1' AND r.semester_id = (SELECT MAX(semester_id) FROM pembelajaran_rapor) LIMIT 1",
				[],
				|r| Ok((r.get(0)?, r.get(1)?)),
			)
			.unwrap();
		conn.execute("UPDATE users SET password_hash = ?1 WHERE username = ?2", [bcrypt::hash("Uji-Drive-2026", 4).unwrap(), username.clone()]).unwrap();

		let kode = "ABCD-EFGH-JKLM";
		let (isi, ikut) = susun_paket(&conn, "2026-12-13 21:00:00", "https://drive.google.com/drive/folders/uji", "").unwrap();
		assert!(ikut.iter().any(|(_, u, _)| *u == username));
		let paket = baca_berkas(&bungkus(kode, "paket", "2026-12-13 21:00:00", &isi)).unwrap();

		assert!(buka_paket_guru(kode, &paket, &username, "salah").unwrap_err().contains("Password salah"));
		let r = buka_paket_guru(kode, &paket, &username.to_uppercase(), "Uji-Drive-2026").unwrap();
		assert_eq!(r["guru"]["username"], username.as_str());
		assert!(r["paket"]["rombel"].as_array().unwrap().iter().any(|x| x["rombongan_belajar_id"] == rombel.as_str()));
		// Guru lain tidak bisa membuka bagian guru ini walau tahu Kode Paket.
		let lain = ikut.iter().find(|(_, u, _)| *u != username).map(|(_, u, _)| u.clone());
		if let Some(lain) = lain {
			assert!(buka_paket_guru(kode, &paket, &lain, "Uji-Drive-2026").is_err());
		}

		// Kiriman wali kelas: kehadiran siswa pertama.
		let siswa: String = conn.query_row("SELECT peserta_didik_id FROM anggota_rombel WHERE rombongan_belajar_id = ?1 LIMIT 1", [&rombel], |r| r.get(0)).unwrap();
		let sem = r["paket"]["semesterId"].as_str().unwrap().to_string();
		let body = json!({ "semester_id": sem, "rombongan_belajar_id": rombel, "siswa": [{ "peserta_didik_id": siswa, "sakit": 2, "izin": 1, "alpa": 0, "catatan": "Uji Drive", "naik": null }] });
		let bsalt = r["bsalt"].as_str().unwrap();
		let cek = r["cek"].as_str().unwrap();
		assert!(buat_kiriman(kode, bsalt, cek, &username, "salah", "kirim-walas", &body, "2026-12-13 21:05:00").is_err());
		let file = buat_kiriman(kode, bsalt, cek, &username, "Uji-Drive-2026", "kirim-walas", &body, "2026-12-13 21:05:00").unwrap();

		let (id, t, info) = periksa_satu(&conn, kode, &file).unwrap();
		assert_eq!(info["status"], "baru");
		terapkan_satu(&mut conn, &t).unwrap();
		conn.execute(
			"INSERT OR REPLACE INTO drive_kiriman (id, username, jenis, target, dibuat, diproses_at) VALUES (?1, ?2, ?3, ?4, ?5, 'uji')",
			rusqlite::params![id, t.username, t.jenis, t.target, t.dibuat],
		)
		.unwrap();
		let sakit: i64 = conn.query_row("SELECT sakit FROM rapor_siswa WHERE peserta_didik_id = ?1 AND semester_id = ?2", [&siswa, &sem], |r| r.get(0)).unwrap();
		assert_eq!(sakit, 2);
		assert_eq!(periksa_satu(&conn, kode, &file).unwrap().2["status"], "sudah");
		// File yang lebih lama dari yang sudah diterapkan → "lama".
		let lama = buat_kiriman(kode, bsalt, cek, &username, "Uji-Drive-2026", "kirim-walas", &body, "2026-12-13 20:00:00").unwrap();
		assert_eq!(periksa_satu(&conn, kode, &lama).unwrap().2["status"], "lama");

		// Isi diubah orang lain (satu byte data) → ditolak.
		let mut palsu: Berkas = serde_json::from_slice(&file).unwrap();
		let mut d = B64.decode(&palsu.data).unwrap();
		let n = d.len() - 1;
		d[n] ^= 1;
		palsu.data = B64.encode(d);
		assert!(periksa_satu(&conn, kode, &serde_json::to_vec(&palsu).unwrap()).is_err());
		// Kode Paket salah → ditolak.
		assert!(periksa_satu(&conn, "ZZZZ-ZZZZ-ZZZZ", &file).is_err());
	}

	#[test]
	fn isi_folder_sematan() {
		let html = r#"<div class="flip-entry" id="entry-1PaketFolder123" tabindex="0"><a href="https://drive.google.com/drive/folders/1PaketFolder123" target="_blank"><div class="flip-entry-info"><div class="flip-entry-title">Paket</div></div></a></div>
<div class="flip-entry" id="entry-1KirimanFolder45"><a href="https://drive.google.com/drive/folders/1KirimanFolder45"><div class="flip-entry-title">Kiriman</div></a></div>
<div class="flip-entry" id="entry-1FileNilapor6789"><a href="https://drive.google.com/file/d/1FileNilapor6789/view?usp=drive_web"><div class="flip-entry-title">NILAPOR Paket Guru.nilapor</div></a></div>"#;
		let isi = baca_isi_folder(html);
		assert_eq!(isi.len(), 3);
		assert!(isi[0].folder && isi[0].nama == "Paket" && isi[0].id == "1PaketFolder123");
		assert!(isi[1].folder && isi[1].nama == "Kiriman");
		assert!(!isi[2].folder && isi[2].nama.ends_with(".nilapor"));
	}

	#[test]
	fn tautan_drive() {
		assert!(matches!(baca_tautan("https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=sharing"), Ok(Tautan::File(id)) if id == "1AbCdEfGhIjKlMn"));
		assert!(matches!(baca_tautan("https://drive.google.com/drive/folders/1XyZ_abc-1234567?usp=drive_link"), Ok(Tautan::Folder(id)) if id == "1XyZ_abc-1234567"));
		assert!(matches!(baca_tautan("https://drive.google.com/open?id=1AbCdEfGhIjKlMn"), Ok(Tautan::File(_))));
		assert!(baca_tautan("https://example.com/x").is_err());
	}
}
