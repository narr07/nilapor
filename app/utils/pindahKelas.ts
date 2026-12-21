// Pindah data satu kelas antar laptop admin (mis. wali kelas mengisi di laptopnya sendiri, lalu
// datanya dimasukkan ke laptop operator). Nomor id pembelajaran, TP, dan kegiatan kokurikuler
// berbeda di tiap database, jadi file memakai kunci yang sama di semua laptop: id Dapodik untuk
// kelas/siswa/ekskul, kode atau nama mapel, uid atau teks TP, dan nama kegiatan kokurikuler.

type Q = <T = Record<string, any>>(sql: string, params?: unknown[]) => Promise<T[]>;
export interface Perintah { sql: string, params: unknown[] }

interface TpF { uid: string, deskripsi: string, tingkat: number, semester: number, urutan: number }
export interface FileKelas {
	jenis: "nilapor-kelas"
	versi: 1
	dibuat: string
	semester_id: string
	kelas: { id: string, nama: string }
	siswa: { id: string, nama: string }[]
	mapel: { kode: string, nama: string, singkat: string, tp: TpF[], nilai: { siswa: string, nilai: number | null, optimal: string[], perlu: string[] }[] }[]
	walas: { siswa: string, sakit: number | null, izin: number | null, alpa: number | null, catatan: string | null, naik: number | null, kokurikuler: string | null }[]
	ekskul: { ekskul: string, nama: string, siswa: string, predikat: string | null, keterangan: string | null }[]
	kokurikuler: { nama: string, tema: string | null, tujuan: string | null, tingkat: string, dimensi: string, subdimensi: string, urutan: number, nilai: { siswa: string, capaian: string }[] }[]
}

const ids = (s: string): number[] => JSON.parse(s || "[]");

export async function eksporKelas(q: Q, sem: string, rombel: string, dibuat: string): Promise<FileKelas> {
	const [k] = await q<{ nama: string }>("SELECT nama FROM rombel WHERE rombongan_belajar_id = ? AND semester_id = ?", [rombel, sem]);
	if (!k)
		throw new Error("Kelas tidak ditemukan");
	const siswa = await q<{ id: string, nama: string }>(
		`SELECT pd.peserta_didik_id AS id, pd.nama FROM anggota_rombel a JOIN peserta_didik pd USING (peserta_didik_id)
		WHERE a.rombongan_belajar_id = ? ORDER BY pd.nama`,
		[rombel]
	);
	const tpRows = await q<TpF & { id: number }>("SELECT id, uid, deskripsi, tingkat, semester, urutan FROM tujuan_pembelajaran");
	const tpById = new Map(tpRows.map(t => [t.id, t]));
	const uid = (id: number) => tpById.get(id)?.uid;

	const pr = await q<{ id: number, kode: string, nama: string, singkat: string }>(
		`SELECT pr.id, m.kode, m.nama, m.singkat FROM pembelajaran_rapor pr JOIN mapel_rapor m ON m.kode = pr.kode_mapel
		WHERE pr.semester_id = ? AND pr.rombongan_belajar_id = ? ORDER BY m.urutan, m.kode`,
		[sem, rombel]
	);
	const mapel: FileKelas["mapel"] = [];
	for (const p of pr) {
		const rows = await q<{ siswa: string, nilai: number | null, tp_optimal: string, tp_perlu: string }>(
			"SELECT peserta_didik_id AS siswa, nilai, tp_optimal, tp_perlu FROM nilai_rapor WHERE pembelajaran_rapor_id = ?",
			[p.id]
		);
		if (!rows.length)
			continue;
		const dipakai = new Set<number>();
		const nilai = rows.map((r) => {
			const o = ids(r.tp_optimal);
			const pl = ids(r.tp_perlu);
			[...o, ...pl].forEach(i => dipakai.add(i));
			return { siswa: r.siswa, nilai: r.nilai, optimal: o.map(uid).filter(Boolean) as string[], perlu: pl.map(uid).filter(Boolean) as string[] };
		});
		const tp = [...dipakai].map(i => tpById.get(i)).filter(Boolean).map(t => ({ uid: t!.uid, deskripsi: t!.deskripsi, tingkat: t!.tingkat, semester: t!.semester, urutan: t!.urutan }));
		mapel.push({ kode: p.kode, nama: p.nama, singkat: p.singkat, tp, nilai });
	}

	const walas = await q<FileKelas["walas"][number]>(
		"SELECT peserta_didik_id AS siswa, sakit, izin, alpa, catatan, naik, kokurikuler FROM rapor_siswa WHERE semester_id = ? AND rombongan_belajar_id = ?",
		[sem, rombel]
	);
	const ekskul = await q<FileKelas["ekskul"][number]>(
		`SELECT n.rombongan_belajar_id AS ekskul, r.nama, n.peserta_didik_id AS siswa, n.predikat, n.keterangan
		FROM nilai_ekskul n JOIN rombel r USING (rombongan_belajar_id) JOIN anggota_rombel a ON a.peserta_didik_id = n.peserta_didik_id AND a.rombongan_belajar_id = ?
		WHERE n.semester_id = ?`,
		[rombel, sem]
	);
	const keg = await q<{ id: number } & Omit<FileKelas["kokurikuler"][number], "nilai">>(
		"SELECT id, nama, tema, tujuan, tingkat, dimensi, subdimensi, urutan FROM kokurikuler_kegiatan WHERE semester_id = ?",
		[sem]
	);
	const kokurikuler: FileKelas["kokurikuler"] = [];
	for (const { id, ...g } of keg) {
		const nilai = await q<{ siswa: string, capaian: string }>(
			`SELECT n.peserta_didik_id AS siswa, n.capaian FROM nilai_kokurikuler n
			JOIN anggota_rombel a ON a.peserta_didik_id = n.peserta_didik_id AND a.rombongan_belajar_id = ? WHERE n.kegiatan_id = ?`,
			[rombel, id]
		);
		if (nilai.length)
			kokurikuler.push({ ...g, nilai });
	}
	return { jenis: "nilapor-kelas", versi: 1, dibuat, semester_id: sem, kelas: { id: rombel, nama: k.nama }, siswa, mapel, walas, ekskul, kokurikuler };
}

export function bacaFileKelas(teks: string): FileKelas {
	let d: any;
	try {
		d = JSON.parse(teks);
	}
	catch {
		throw new Error("File tidak bisa dibaca. Pilih file hasil Ekspor Data Kelas NILAPOR.");
	}
	if (d?.jenis !== "nilapor-kelas" || !Array.isArray(d.mapel))
		throw new Error("Ini bukan file Ekspor Data Kelas NILAPOR.");
	if (d.versi !== 1)
		throw new Error("File dibuat NILAPOR versi lain. Perbarui NILAPOR di kedua laptop.");
	return d;
}

export interface Hitung { baru: number, ubah: number, sama: number }
export interface MapelRencana extends Hitung { kode: string, label: string, target: number | null, tpBaru: number }
export interface Rencana {
	kelas: string
	lewatSiswa: number
	pilihanMapel: { value: number, label: string, kode: string, guruLain: boolean }[]
	mapel: MapelRencana[]
	walas: Hitung
	ekskul: Hitung & { lewat: number }
	kokurikuler: Hitung & { kegiatanBaru: number }
}
export interface Pilihan { mapel: Record<string, number | null>, walas: boolean, ekskul: boolean, kokurikuler: boolean }

const kecil = (s: string) => s.trim().toLowerCase();
const samaSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
function tambah(h: Hitung, ada: boolean, sama: boolean) {
	if (!ada)
		h.baru++;
	else if (sama)
		h.sama++;
	else h.ubah++;
}

// Membaca keadaan laptop tujuan, lalu menghitung ringkasan dan perintah SQL untuk pilihan tertentu.
export async function siapkanImpor(q: Q, d: FileKelas) {
	const [kelas] = await q<{ nama: string, ptk_id: string | null }>("SELECT nama, ptk_id FROM rombel WHERE rombongan_belajar_id = ? AND semester_id = ?", [d.kelas.id, d.semester_id]);
	if (!kelas)
		throw new Error(`${d.kelas.nama} semester ${d.semester_id} tidak ada di laptop ini. Ambil data Dapodik semester itu dulu.`);
	const anggota = new Set((await q<{ id: string }>("SELECT peserta_didik_id AS id FROM anggota_rombel WHERE rombongan_belajar_id = ?", [d.kelas.id])).map(r => r.id));
	const pr = await q<{ id: number, kode: string, nama: string, singkat: string, ptk_id: string | null }>(
		`SELECT pr.id, m.kode, m.nama, m.singkat, pr.ptk_id FROM pembelajaran_rapor pr JOIN mapel_rapor m ON m.kode = pr.kode_mapel
		WHERE pr.semester_id = ? AND pr.rombongan_belajar_id = ? ORDER BY m.urutan, m.kode`,
		[d.semester_id, d.kelas.id]
	);
	const tp = await q<{ id: number, uid: string, kode_mapel: string, tingkat: number, semester: number, deskripsi: string }>(
		"SELECT id, uid, kode_mapel, tingkat, semester, deskripsi FROM tujuan_pembelajaran"
	);
	const uidAda = new Set(tp.map(t => t.uid));
	const uidById = new Map(tp.map(t => [t.id, t.uid]));
	const nilaiAda = new Map<string, { nilai: number | null, o: string[], p: string[] }>();
	for (const r of await q<{ pr: number, siswa: string, nilai: number | null, tp_optimal: string, tp_perlu: string }>(
		`SELECT pembelajaran_rapor_id AS pr, peserta_didik_id AS siswa, nilai, tp_optimal, tp_perlu FROM nilai_rapor
		WHERE pembelajaran_rapor_id IN (SELECT id FROM pembelajaran_rapor WHERE semester_id = ? AND rombongan_belajar_id = ?)`,
		[d.semester_id, d.kelas.id]
	)) {
		const u = (s: string) => ids(s).map(i => uidById.get(i) ?? `#${i}`);
		nilaiAda.set(`${r.pr}|${r.siswa}`, { nilai: r.nilai, o: u(r.tp_optimal), p: u(r.tp_perlu) });
	}
	const walasAda = new Map((await q<FileKelas["walas"][number]>(
		"SELECT peserta_didik_id AS siswa, sakit, izin, alpa, catatan, naik, kokurikuler FROM rapor_siswa WHERE semester_id = ?",
		[d.semester_id]
	)).map(r => [r.siswa, r]));
	const ekskulRombel = new Set((await q<{ id: string }>("SELECT rombongan_belajar_id AS id FROM rombel WHERE semester_id = ?", [d.semester_id])).map(r => r.id));
	const ekskulAda = new Map((await q<{ e: string, s: string, predikat: string | null, keterangan: string | null }>(
		"SELECT rombongan_belajar_id AS e, peserta_didik_id AS s, predikat, keterangan FROM nilai_ekskul WHERE semester_id = ?",
		[d.semester_id]
	)).map(r => [`${r.e}|${r.s}`, r]));
	const keg = await q<{ id: number, nama: string }>("SELECT id, nama FROM kokurikuler_kegiatan WHERE semester_id = ?", [d.semester_id]);
	const kokAda = new Map((await q<{ k: number, s: string, capaian: string }>(
		"SELECT kegiatan_id AS k, peserta_didik_id AS s, capaian FROM nilai_kokurikuler WHERE kegiatan_id IN (SELECT id FROM kokurikuler_kegiatan WHERE semester_id = ?)",
		[d.semester_id]
	)).map(r => [`${r.k}|${r.s}`, r.capaian]));

	// Mapel yang diajar guru lain (mis. PAI, PJOK) bawaannya tidak diimpor: nilainya milik guru itu.
	const guruLain = (p: typeof pr[number]) => !!p.ptk_id && !!kelas.ptk_id && p.ptk_id !== kelas.ptk_id;
	const pilihanMapel = pr.map(p => ({ value: p.id, label: p.singkat || p.nama, kode: p.kode, guruLain: guruLain(p) }));
	const cocokkan = (m: FileKelas["mapel"][number]) =>
		pr.find(p => p.kode === m.kode)
		?? pr.find(p => kecil(p.nama) === kecil(m.nama) || (!!m.singkat && kecil(p.singkat) === kecil(m.singkat)))
		?? null;
	const lewatSiswa = d.siswa.filter(s => !anggota.has(s.id)).length;

	// TP sumber → uid di laptop ini: uid yang sama, lalu teks yang sama di mapel/tingkat/semester
	// tujuan. Selain itu TP ditambahkan (uid ikut dari file).
	function petaTp(m: FileKelas["mapel"][number], kodeTujuan: string) {
		const peta = new Map<string, string>();
		const baru: TpF[] = [];
		for (const t of m.tp) {
			const sama = uidAda.has(t.uid)
				? t.uid
				: tp.find(x => x.kode_mapel === kodeTujuan && x.tingkat === t.tingkat && x.semester === t.semester && kecil(x.deskripsi) === kecil(t.deskripsi))?.uid;
			peta.set(t.uid, sama ?? t.uid);
			if (!sama)
				baru.push(t);
		}
		return { peta, baru };
	}

	function hitungMapel(m: FileKelas["mapel"][number], target: number | null): MapelRencana {
		const r: MapelRencana = { kode: m.kode, label: m.singkat || m.nama, target, tpBaru: 0, baru: 0, ubah: 0, sama: 0 };
		const p = pr.find(x => x.id === target);
		if (!p)
			return r;
		const { peta, baru } = petaTp(m, p.kode);
		r.tpBaru = baru.length;
		for (const n of m.nilai.filter(n => anggota.has(n.siswa))) {
			const a = nilaiAda.get(`${p.id}|${n.siswa}`);
			const o = n.optimal.map(u => peta.get(u) ?? u);
			const pl = n.perlu.map(u => peta.get(u) ?? u);
			tambah(r, !!a, !!a && a.nilai === n.nilai && samaSet(a.o, o) && samaSet(a.p, pl));
		}
		return r;
	}

	const walas: Hitung = { baru: 0, ubah: 0, sama: 0 };
	for (const w of d.walas.filter(w => anggota.has(w.siswa))) {
		const a = walasAda.get(w.siswa);
		tambah(walas, !!a, !!a && (["sakit", "izin", "alpa", "catatan", "naik", "kokurikuler"] as const).every(k => (a[k] ?? null) === (w[k] ?? null)));
	}
	const ekskul = { baru: 0, ubah: 0, sama: 0, lewat: 0 };
	for (const e of d.ekskul.filter(e => anggota.has(e.siswa))) {
		if (!ekskulRombel.has(e.ekskul)) {
			ekskul.lewat++;
			continue;
		}
		const a = ekskulAda.get(`${e.ekskul}|${e.siswa}`);
		tambah(ekskul, !!a, !!a && a.predikat === e.predikat && a.keterangan === e.keterangan);
	}
	const kokurikuler = { baru: 0, ubah: 0, sama: 0, kegiatanBaru: 0 };
	for (const g of d.kokurikuler) {
		const ada = keg.find(x => x.nama === g.nama);
		if (!ada)
			kokurikuler.kegiatanBaru++;
		for (const n of g.nilai.filter(n => anggota.has(n.siswa))) {
			const a = ada ? kokAda.get(`${ada.id}|${n.siswa}`) : undefined;
			tambah(kokurikuler, a !== undefined, a === n.capaian);
		}
	}

	const rencana = (pilih?: Pilihan["mapel"]): Rencana => ({
		kelas: kelas.nama,
		lewatSiswa,
		pilihanMapel,
		mapel: d.mapel.map((m) => {
			const p = cocokkan(m);
			return hitungMapel(m, pilih && m.kode in pilih ? pilih[m.kode]! : p && !guruLain(p) ? p.id : null);
		}),
		walas,
		ekskul,
		kokurikuler
	});

	function perintah(pilih: Pilihan): Perintah[] {
		const out: Perintah[] = [];
		const sem = d.semester_id;
		for (const m of d.mapel) {
			const p = pr.find(x => x.id === pilih.mapel[m.kode]);
			if (!p)
				continue;
			const { peta, baru } = petaTp(m, p.kode);
			for (const t of baru)
				out.push({ sql: "INSERT INTO tujuan_pembelajaran (uid, kode_mapel, tingkat, semester, deskripsi, urutan) VALUES (?, ?, ?, ?, ?, ?)", params: [t.uid, p.kode, t.tingkat, t.semester, t.deskripsi, t.urutan] });
			const daftarId = "(SELECT json_group_array(id) FROM (SELECT t.id FROM json_each(?) j JOIN tujuan_pembelajaran t ON t.uid = j.value ORDER BY j.key))";
			for (const n of m.nilai.filter(n => anggota.has(n.siswa))) {
				out.push({
					sql: `INSERT INTO nilai_rapor (pembelajaran_rapor_id, peserta_didik_id, nilai, tp_optimal, tp_perlu, updated_at)
					VALUES (?, ?, ?, ${daftarId}, ${daftarId}, datetime('now','localtime'))
					ON CONFLICT (pembelajaran_rapor_id, peserta_didik_id) DO UPDATE SET
						nilai = excluded.nilai, tp_optimal = excluded.tp_optimal, tp_perlu = excluded.tp_perlu, updated_at = excluded.updated_at`,
					params: [p.id, n.siswa, n.nilai, JSON.stringify(n.optimal.map(u => peta.get(u) ?? u)), JSON.stringify(n.perlu.map(u => peta.get(u) ?? u))]
				});
			}
		}
		if (pilih.walas) {
			for (const w of d.walas.filter(w => anggota.has(w.siswa))) {
				out.push({
					sql: `INSERT INTO rapor_siswa (semester_id, peserta_didik_id, rombongan_belajar_id, sakit, izin, alpa, catatan, naik, kokurikuler, updated_at)
					VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'))
					ON CONFLICT (semester_id, peserta_didik_id) DO UPDATE SET rombongan_belajar_id = excluded.rombongan_belajar_id,
						sakit = excluded.sakit, izin = excluded.izin, alpa = excluded.alpa, catatan = excluded.catatan, naik = excluded.naik,
						kokurikuler = excluded.kokurikuler, updated_at = excluded.updated_at`,
					params: [sem, w.siswa, d.kelas.id, w.sakit, w.izin, w.alpa, w.catatan, w.naik, w.kokurikuler]
				});
			}
		}
		if (pilih.ekskul) {
			for (const e of d.ekskul.filter(e => anggota.has(e.siswa) && ekskulRombel.has(e.ekskul))) {
				out.push({
					sql: `INSERT INTO nilai_ekskul (semester_id, rombongan_belajar_id, peserta_didik_id, predikat, keterangan, updated_at)
					VALUES (?, ?, ?, ?, ?, datetime('now','localtime'))
					ON CONFLICT (semester_id, rombongan_belajar_id, peserta_didik_id) DO UPDATE SET
						predikat = excluded.predikat, keterangan = excluded.keterangan, updated_at = excluded.updated_at`,
					params: [sem, e.ekskul, e.siswa, e.predikat, e.keterangan]
				});
			}
		}
		if (pilih.kokurikuler) {
			for (const g of d.kokurikuler) {
				if (!keg.some(x => x.nama === g.nama)) {
					out.push({
						sql: "INSERT INTO kokurikuler_kegiatan (semester_id, nama, tema, tujuan, tingkat, dimensi, subdimensi, urutan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
						params: [sem, g.nama, g.tema, g.tujuan, g.tingkat, g.dimensi, g.subdimensi, g.urutan]
					});
				}
				for (const n of g.nilai.filter(n => anggota.has(n.siswa))) {
					out.push({
						sql: `INSERT INTO nilai_kokurikuler (kegiatan_id, peserta_didik_id, capaian, updated_at)
						VALUES ((SELECT id FROM kokurikuler_kegiatan WHERE semester_id = ? AND nama = ? ORDER BY id LIMIT 1), ?, ?, datetime('now','localtime'))
						ON CONFLICT (kegiatan_id, peserta_didik_id) DO UPDATE SET capaian = excluded.capaian, updated_at = excluded.updated_at`,
						params: [sem, g.nama, n.siswa, n.capaian]
					});
				}
			}
		}
		return out;
	}

	return { rencana, perintah };
}
