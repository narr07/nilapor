import { isTauri, invoke as tauriInvoke } from "@tauri-apps/api/core";

// Penghubung frontend ↔ backend. Di aplikasi (Tauri) semuanya lewat `invoke`. Di browser (guru
// membuka link Sesi Online), perintah yang sama dijawab server laptop admin (src-tauri/src/web.rs):
// SQL ke ruang kerja guru, kirim nilai langsung ke admin. Fitur khusus laptop admin ditolak.
export { isTauri };

export const diBrowser = () => !isTauri();

const TOKEN_KEY = "nilapor:web-token";

export function webToken(): string | null {
	try {
		return sessionStorage.getItem(TOKEN_KEY);
	}
	catch {
		return null;
	}
}

export function setWebToken(token: string | null) {
	try {
		if (token)
			sessionStorage.setItem(TOKEN_KEY, token);
		else
			sessionStorage.removeItem(TOKEN_KEY);
	}
	catch {}
}

// Koneksi ke laptop admin putus: penanda simpan di sidebar ikut menunjukkan gagal (didaftarkan plugin web.client).
let saatPutus: ((pesan: string) => void) | null = null;
export function aturSaatPutus(cb: ((pesan: string) => void) | null) {
	saatPutus = cb;
}

export async function webApi<T>(path: string, body: unknown = {}): Promise<T> {
	let res: Response;
	try {
		res = await fetch(path, {
			method: "POST",
			headers: { "content-type": "application/json", "x-nilapor-token": webToken() ?? "" },
			body: JSON.stringify(body)
		});
	}
	catch {
		const pesan = "Tidak terhubung ke laptop admin. Pastikan Sesi Online masih dibuka, lalu coba lagi.";
		saatPutus?.(pesan);
		throw new Error(pesan);
	}
	const data = await res.json().catch(() => ({}));
	if (res.status === 401 && path !== "/api/web/masuk") {
		// Sesi ditutup admin atau token kedaluwarsa: kembali ke halaman masuk.
		setWebToken(null);
		try {
			sessionStorage.removeItem("nilapor:session");
		}
		catch {}
		if (location.pathname !== "/login")
			location.href = "/login";
	}
	if (!res.ok)
		throw new Error(data?.error || `Permintaan gagal (${res.status})`);
	return data as T;
}

// Setiap perubahan data di browser memicu simpan langsung ke admin (didaftarkan plugin web.client).
let saatBerubah: (() => void) | null = null;
let jeda = 0;
export function aturSaatBerubah(cb: (() => void) | null) {
	saatBerubah = cb;
}
// Dipakai saat memuat data awal dari admin: perubahan itu tidak perlu dikirim balik.
export async function tanpaSimpanOtomatis<T>(fn: () => Promise<T>): Promise<T> {
	jeda++;
	try {
		return await fn();
	}
	finally {
		jeda--;
	}
}
function berubah() {
	if (!jeda)
		saatBerubah?.();
}

// Jalur kirim aplikasi guru → jalur browser (pakai token, bukan PIN/password).
const JALUR_KIRIM: Record<string, string> = {
	"/api/tarik": "/api/web/paket",
	"/api/kirim": "/api/web/kirim",
	"/api/kirim-walas": "/api/web/kirim-walas",
	"/api/kirim-ekskul": "/api/web/kirim-ekskul"
};

function unduh(fileName: string, bytes: number[] | Uint8Array) {
	const blob = new Blob([new Uint8Array(bytes)]);
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = fileName;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function invoke<T = unknown>(cmd: string, args: Record<string, any> = {}): Promise<T> {
	if (isTauri())
		return tauriInvoke<T>(cmd, args);

	switch (cmd) {
		case "db_query":
			return webApi<T>("/api/web/db", { op: "query", sql: args.sql, params: args.params ?? [] });
		case "db_execute": {
			const r = await webApi<T>("/api/web/db", { op: "execute", sql: args.sql, params: args.params ?? [] });
			berubah();
			return r;
		}
		case "db_batch": {
			const r = await webApi<T>("/api/web/db", { op: "batch", statements: args.statements ?? [] });
			berubah();
			return r;
		}
		case "http_post_json": {
			const jalur = JALUR_KIRIM[new URL(String(args.url), location.origin).pathname];
			if (!jalur)
				throw new Error("Alamat ini tidak tersedia di browser.");
			const { pin: _pin, username: _u, password: _p, ...body } = args.body ?? {};
			return webApi<T>(jalur, body);
		}
		// Akun guru di ruang kerja sudah dibuat server saat masuk.
		case "guru_set_local_user":
		case "reveal_file":
		case "open_data_dir":
			return undefined as T;
		case "auth_logout":
			await webApi("/api/web/keluar").catch(() => {});
			setWebToken(null);
			return undefined as T;
		case "save_to_downloads":
			unduh(String(args.fileName), args.bytes ?? []);
			return String(args.fileName) as T;
		case "buka_tautan":
			window.open(String(args.url), "_blank", "noopener");
			return undefined as T;
		default:
			throw new Error("Fitur ini hanya tersedia di aplikasi NILAPOR. Lewat browser, guru cukup mengisi nilai.");
	}
}

// PDF langsung tanpa dialog cetak: hanya aplikasi desktop Windows (WebView2). Di Android dan browser
// guru tetap lewat Cetak → Simpan sebagai PDF. Mengembalikan path file di Downloads.
export const bisaPdf = () => isTauri() && navigator.userAgent.includes("Windows");
export const simpanPdf = (nama: string, kertas: { w: number, h: number }) =>
	invoke<string>("simpan_pdf", { nama: `${nama.replace(/\s+/g, " ").trim()}.pdf`, lebarMm: kertas.w, tinggiMm: kertas.h });
