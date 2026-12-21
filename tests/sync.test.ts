import { Database } from "bun:sqlite";
import { expect, mock, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const dbRsPath = join(import.meta.dir, "..", "src-tauri", "src", "db.rs");
const rs = readFileSync(dbRsPath, "utf8");
// Skema seperti di aplikasi: semua blok execute_batch dan add_column di db.rs. Urutan di berkas
// tidak sama dengan urutan jalan, jadi diulang dua putaran; langkah yang belum bisa jalan dilewati.
const sqlite = new Database(":memory:");
const langkah = [...rs.matchAll(/execute_batch\(\s*"([\s\S]*?)",?\s*\)|add_column\(conn, "(\w+)", "(\w+)", "((?:[^"\\]|\\.)*)"\)/g)]
	.map(m => (m[1] !== undefined ? m[1].replace(/\\"/g, "\"") : `ALTER TABLE ${m[2]} ADD COLUMN ${m[3]} ${m[4]!.replace(/\\"/g, "\"")}`));
for (let putaran = 0; putaran < 2; putaran++) {
	for (const sql of langkah) {
		try {
			sqlite.exec(sql);
		}
		catch {}
	}
}

mock.module("@tauri-apps/api/core", () => ({
	invoke: async (cmd: string, args: any) => {
		if (cmd === "dapodik_request") {
			const r = args.req;
			const palsu = (globalThis as any).dapodikPalsu as Record<string, unknown[]> | undefined;
			if (palsu)
				return { status: 200, body: JSON.stringify({ success: true, rows: palsu[r.path.replace("WebService/", "")] ?? [] }) };
			const u = new URL(`${r.baseUrl}/${r.path}`);
			u.searchParams.set("npsn", r.npsn);
			if (r.semesterId) u.searchParams.set("semester_id", r.semesterId);
			const res = await fetch(u, { headers: { Authorization: `Bearer ${r.token}` } });
			return { status: res.status, body: await res.text() };
		}
		if (cmd === "db_batch") {
			const tx = sqlite.transaction((st: any[]) => st.forEach(s => sqlite.prepare(s.sql).run(...s.params)));
			tx(args.statements);
			return args.statements.length;
		}
		if (cmd === "db_query") return sqlite.prepare(args.sql).all(...args.params);
		if (cmd === "db_execute") return sqlite.prepare(args.sql).run(...args.params).changes;
		throw new Error(`unmocked ${cmd}`);
	},
	isTauri: () => true
}));

const g = globalThis as any;
const sem = await import("../app/utils/semester.ts");
Object.assign(g, sem);
const _dap = await import("../app/composables/useDapodik.ts").catch(() => null);
g.unwrapDapodikBody = (status: number, body: string) => {
	const m = body.match(/^HTTP\/\d(?:\.\d)?\s+(\d{3})/);
	if (!m) return { status, body };
	const i = body.search(/\r?\n\r?\n/);
	return { status: Number(m[1]), body: i === -1 ? "" : body.slice(i).trimStart() };
};
g.explainStatus = (s: number) => `HTTP ${s}`;
const { useDb } = await import("../app/composables/useDb.ts");
g.useDb = useDb;
const { useDapodikSync } = await import("../app/composables/useDapodikSync.ts");

test.skipIf(!process.env.DAPODIK_TOKEN)("tes koneksi + ambil semester + ambil semua", async () => {
	sqlite.prepare("INSERT INTO webservice (nama_aplikasi, ip_dapodik, port, token, npsn) VALUES ('tes','localhost',5774,?,?)").run(process.env.DAPODIK_TOKEN!, process.env.DAPODIK_NPSN!);
	const s = useDapodikSync();
	console.log(await s.testKoneksi());
	console.log(await s.ambilSemester("20261"));
	const r = await s.ambilSemua("20261", m => console.log(" ", m));
	console.log(r);
	// jalankan dua kali: harus idempoten
	await s.ambilSemua("20261", () => {});
	for (const t of ["sekolah", "semester", "ptk", "peserta_didik", "rombel", "anggota_rombel", "pembelajaran", "mata_pelajaran"])
		console.log(t, sqlite.query(`SELECT COUNT(*) c FROM ${t}`).get());
	console.log(sqlite.query("SELECT nama, tingkat, jenis_rombel, ptk_id IS NOT NULL wali FROM rombel").all());
	expect(r.siswa).toBeGreaterThan(0);
	// token salah → pesan Dapodik
	sqlite.run("UPDATE webservice SET token = 'salah'");
	await expect(s.testKoneksi()).rejects.toThrow("Aplikasi tidak terdaftar");
}, 120000);

test("pembaruan otomatis hanya memperbarui identitas, tidak menghapus kelas atau anggota", async () => {
	sqlite.run("DELETE FROM webservice");
	sqlite.prepare("INSERT INTO webservice (nama_aplikasi, ip_dapodik, port, token, npsn) VALUES ('tes','localhost',5774,'t','123')").run();
	sqlite.run("INSERT OR REPLACE INTO rombel (rombongan_belajar_id, semester_id, nama, tingkat, jenis_rombel) VALUES ('R1', '20261', 'Kelas 1', '1', '1')");
	sqlite.run("INSERT OR REPLACE INTO anggota_rombel (anggota_rombel_id, rombongan_belajar_id, peserta_didik_id, semester_id) VALUES ('A1', 'R1', 'S1', '20261')");
	sqlite.run("INSERT OR REPLACE INTO peserta_didik (peserta_didik_id, nama, raw) VALUES ('S1', 'Adeva', '{}')");
	const sekolah = [{ sekolah_id: "SK", npsn: "123", nama: "SD Contoh" }];
	const s = useDapodikSync();
	const g = globalThis as any;

	// Dapodik mengirim siswa kosong → tidak ada yang diubah.
	g.dapodikPalsu = { getSekolah: sekolah, getGtk: [], getPesertaDidik: [] };
	expect(await s.perbaruiIdentitas("20261")).toBeNull();

	const siswa = { peserta_didik_id: "S1", nama: "Adeva", sekolah_asal: "TK Melati", nomor_telepon_seluler: "0812", agama_id_str: "Islam" };
	g.dapodikPalsu = { getSekolah: sekolah, getGtk: [], getPesertaDidik: [siswa] };
	expect(await s.perbaruiIdentitas("20261")).toBe(1);
	expect(JSON.parse((sqlite.query("SELECT raw FROM peserta_didik WHERE peserta_didik_id = 'S1'").get() as any).raw).sekolah_asal).toBe("TK Melati");
	expect(sqlite.query("SELECT COUNT(*) c FROM rombel WHERE rombongan_belajar_id = 'R1'").get()).toEqual({ c: 1 });
	expect(sqlite.query("SELECT COUNT(*) c FROM anggota_rombel WHERE anggota_rombel_id = 'A1'").get()).toEqual({ c: 1 });
	// Dibuka lagi tanpa perubahan di Dapodik → tidak ada pemberitahuan.
	expect(await s.perbaruiIdentitas("20261")).toBe(0);
	g.dapodikPalsu = undefined;
});
