import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { bacaFileKelas, eksporKelas, siapkanImpor } from "../app/utils/pindahKelas";

const SKEMA = `
CREATE TABLE rombel (rombongan_belajar_id TEXT PRIMARY KEY, semester_id TEXT, nama TEXT, jenis_rombel TEXT, ptk_id TEXT);
CREATE TABLE peserta_didik (peserta_didik_id TEXT PRIMARY KEY, nama TEXT);
CREATE TABLE anggota_rombel (rombongan_belajar_id TEXT, peserta_didik_id TEXT);
CREATE TABLE mapel_rapor (kode TEXT PRIMARY KEY, nama TEXT, singkat TEXT, urutan INTEGER DEFAULT 99);
CREATE TABLE pembelajaran_rapor (id INTEGER PRIMARY KEY AUTOINCREMENT, semester_id TEXT, rombongan_belajar_id TEXT, kode_mapel TEXT, ptk_id TEXT, UNIQUE (semester_id, rombongan_belajar_id, kode_mapel));
CREATE TABLE tujuan_pembelajaran (id INTEGER PRIMARY KEY AUTOINCREMENT, kode_mapel TEXT, tingkat INTEGER, semester INTEGER, deskripsi TEXT, urutan INTEGER DEFAULT 0, uid TEXT UNIQUE, sumber TEXT DEFAULT 'admin');
CREATE TABLE nilai_rapor (pembelajaran_rapor_id INTEGER, peserta_didik_id TEXT, nilai INTEGER, tp_optimal TEXT DEFAULT '[]', tp_perlu TEXT DEFAULT '[]', updated_at TEXT, PRIMARY KEY (pembelajaran_rapor_id, peserta_didik_id));
CREATE TABLE rapor_siswa (semester_id TEXT, peserta_didik_id TEXT, rombongan_belajar_id TEXT, sakit INTEGER, izin INTEGER, alpa INTEGER, catatan TEXT, naik INTEGER, updated_at TEXT, kokurikuler TEXT, PRIMARY KEY (semester_id, peserta_didik_id));
CREATE TABLE nilai_ekskul (semester_id TEXT, rombongan_belajar_id TEXT, peserta_didik_id TEXT, predikat TEXT, keterangan TEXT, updated_at TEXT, PRIMARY KEY (semester_id, rombongan_belajar_id, peserta_didik_id));
CREATE TABLE kokurikuler_kegiatan (id INTEGER PRIMARY KEY AUTOINCREMENT, semester_id TEXT, nama TEXT, tema TEXT, tujuan TEXT, tingkat TEXT DEFAULT '[]', dimensi TEXT DEFAULT '[]', urutan INTEGER DEFAULT 0, subdimensi TEXT DEFAULT '{}');
CREATE TABLE nilai_kokurikuler (kegiatan_id INTEGER, peserta_didik_id TEXT, capaian TEXT DEFAULT '{}', updated_at TEXT, PRIMARY KEY (kegiatan_id, peserta_didik_id));
INSERT INTO rombel VALUES ('K5', '20261', 'Kelas 5', '1', 'WALI'), ('PRAM', '20261', 'Pramuka', '51', NULL);
INSERT INTO peserta_didik VALUES ('S1', 'Adeva'), ('S2', 'Tiara');
INSERT INTO anggota_rombel VALUES ('K5', 'S1'), ('K5', 'S2'), ('PRAM', 'S1');
`;

function buat() {
	const db = new Database(":memory:");
	db.exec(SKEMA);
	const q = async (sql: string, params: unknown[] = []) => db.prepare(sql).all(...(params as any[])) as any[];
	return { db, q };
}

test("ekspor kelas dari laptop wali kelas, impor ke laptop operator dengan id berbeda", async () => {
	// Laptop wali kelas: B. Inggris sudah kode wajib, nilai lengkap.
	const a = buat();
	a.db.exec(`
		INSERT INTO mapel_rapor VALUES ('MTK', 'Matematika', 'Matematika', 1), ('ING', 'Bahasa Inggris', 'B. Inggris', 9), ('PAI', 'Pendidikan Agama Islam', 'PAI', 0);
		INSERT INTO pembelajaran_rapor (id, semester_id, rombongan_belajar_id, kode_mapel) VALUES (31, '20261', 'K5', 'PAI'), (34, '20261', 'K5', 'MTK'), (88, '20261', 'K5', 'ING');
		INSERT INTO tujuan_pembelajaran (id, kode_mapel, tingkat, semester, deskripsi, uid) VALUES
			(266, 'MTK', 5, 1, 'Pecahan', 'u-mtk-1'), (267, 'MTK', 5, 1, 'Desimal', 'u-mtk-2'), (300, 'ING', 5, 1, 'Greetings', 'u-ing-lokal');
		INSERT INTO nilai_rapor VALUES
			(34, 'S1', 88, '[266]', '[267]', ''), (34, 'S2', 79, '[267]', '[266]', ''),
			(88, 'S1', 90, '[300]', '[]', ''), (31, 'S1', 95, '[]', '[]', '');
		INSERT INTO rapor_siswa VALUES ('20261', 'S1', 'K5', 1, 2, 0, 'Rajin', 1, '', 'Baik');
		INSERT INTO nilai_ekskul VALUES ('20261', 'PRAM', 'S1', 'B', 'Aktif', '');
		INSERT INTO kokurikuler_kegiatan (id, semester_id, nama) VALUES (1, '20261', 'Hemat Energi');
		INSERT INTO nilai_kokurikuler VALUES (1, 'S1', '{"penalaran":"B"}', '');
	`);
	const file = bacaFileKelas(JSON.stringify(await eksporKelas(a.q, "20261", "K5", "2026-12-21 12:00")));
	expect(file.mapel.map(m => m.kode)).toEqual(["PAI", "MTK", "ING"]);
	expect(file.siswa.map(s => s.nama)).toEqual(["Adeva", "Tiara"]);

	// Laptop operator: id lain, B. Inggris masih kode lama, TP Matematika sudah ada (uid sama),
	// TP B. Inggris ada dengan uid lain tapi teks sama, nilai PAI dari guru PAI sudah ada.
	const b = buat();
	b.db.exec(`
		INSERT INTO mapel_rapor VALUES ('MTK', 'Matematika', 'Matematika', 1), ('ING-LAMA', 'Bahasa Inggris', 'B. Inggris', 20), ('PAI', 'Pendidikan Agama Islam', 'PAI', 0);
		INSERT INTO pembelajaran_rapor (id, semester_id, rombongan_belajar_id, kode_mapel, ptk_id) VALUES (5, '20261', 'K5', 'PAI', 'GURU-PAI'), (7, '20261', 'K5', 'MTK', 'WALI'), (9, '20261', 'K5', 'ING-LAMA', 'WALI');
		INSERT INTO tujuan_pembelajaran (id, kode_mapel, tingkat, semester, deskripsi, uid) VALUES
			(10, 'MTK', 5, 1, 'Pecahan', 'u-mtk-1'), (11, 'ING-LAMA', 5, 1, 'greetings', 'u-ing-op');
		INSERT INTO nilai_rapor VALUES (7, 'S1', 88, '[10]', '[]', ''), (5, 'S1', 80, '[]', '[]', '');
		INSERT INTO rapor_siswa VALUES ('20261', 'S1', 'K5', 1, 2, 0, 'Rajin', 1, '', 'Baik');
	`);
	const imp = await siapkanImpor(b.q, file);
	const r = imp.rencana();
	expect(r.mapel.map(m => [m.label, m.target, m.baru, m.ubah, m.sama, m.tpBaru])).toEqual([
		["PAI", null, 0, 0, 0, 0],
		["Matematika", 7, 1, 1, 0, 1],
		["B. Inggris", 9, 1, 0, 0, 0]
	]);
	expect(r.walas).toEqual({ baru: 0, ubah: 0, sama: 1 });
	expect(r.ekskul).toEqual({ baru: 1, ubah: 0, sama: 0, lewat: 0 });
	expect(r.kokurikuler).toEqual({ baru: 1, ubah: 0, sama: 0, kegiatanBaru: 1 });

	expect(imp.rencana({ PAI: 5 }).mapel[0]).toMatchObject({ target: 5, ubah: 1 });

	// PAI diajar guru lain: bawaannya tidak diimpor, nilai guru PAI di operator tetap.
	const perintah = imp.perintah({ mapel: Object.fromEntries(r.mapel.map(m => [m.kode, m.target])), walas: true, ekskul: true, kokurikuler: true });
	b.db.transaction(() => perintah.forEach(p => b.db.prepare(p.sql).run(...(p.params as any[]))))();

	const nilai = (pr: number, s: string) => b.db.prepare(
		`SELECT n.nilai, (SELECT group_concat(t.deskripsi) FROM json_each(n.tp_optimal) j JOIN tujuan_pembelajaran t ON t.id = j.value) o,
		(SELECT group_concat(t.deskripsi) FROM json_each(n.tp_perlu) j JOIN tujuan_pembelajaran t ON t.id = j.value) p
		FROM nilai_rapor n WHERE pembelajaran_rapor_id = ? AND peserta_didik_id = ?`
	).get(pr, s);
	expect(nilai(5, "S1")).toEqual({ nilai: 80, o: null, p: null });
	expect(nilai(7, "S1")).toEqual({ nilai: 88, o: "Pecahan", p: "Desimal" });
	expect(nilai(7, "S2")).toEqual({ nilai: 79, o: "Desimal", p: "Pecahan" });
	expect(nilai(9, "S1")).toEqual({ nilai: 90, o: "greetings", p: null });
	expect(b.db.prepare("SELECT kode_mapel FROM tujuan_pembelajaran WHERE uid = 'u-mtk-2'").get()).toEqual({ kode_mapel: "MTK" });
	expect(b.db.prepare("SELECT predikat FROM nilai_ekskul WHERE peserta_didik_id = 'S1'").get()).toEqual({ predikat: "B" });
	expect(b.db.prepare("SELECT n.capaian FROM nilai_kokurikuler n JOIN kokurikuler_kegiatan k ON k.id = n.kegiatan_id WHERE k.nama = 'Hemat Energi'").get()).toEqual({ capaian: "{\"penalaran\":\"B\"}" });

	// Impor kedua kali: semua sudah sama.
	const ulang = (await siapkanImpor(b.q, file)).rencana({ PAI: null, MTK: 7, ING: 9 });
	expect(ulang.mapel.map(m => m.baru + m.ubah)).toEqual([0, 0, 0]);
	expect(ulang.kokurikuler).toEqual({ baru: 0, ubah: 0, sama: 1, kegiatanBaru: 0 });

	await expect(siapkanImpor(b.q, { ...file, kelas: { id: "X", nama: "Kelas 9" } })).rejects.toThrow("tidak ada di laptop ini");
	expect(() => bacaFileKelas("{}")).toThrow("bukan file");
});
