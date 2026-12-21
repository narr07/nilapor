import type { RaporKelas } from "~/composables/useRapor";
import type { Sel } from "./excelGaya";
import { bulat2, G, gabung, gaya, kolom, lembar, peringkat, tandaTangan, tulis, XLSX } from "./excelGaya";
import { sheetName } from "./nilaiExcel";

// Leger nilai rapor: satu sheet per kelas, satu baris per siswa (urut nama), lalu Jumlah, Rata-rata,
// dan Peringkat. Diambil dari data yang sama dengan cetak rapor, jadi angkanya pasti sama dengan rapor.
// Jumlah/rata-rata/peringkat ditulis sebagai rumus, jadi tetap benar kalau nilai diubah di Excel.


const rataDari = (xs: (number | null)[]) => {
	const ada = xs.filter((x): x is number => x !== null);
	return ada.length ? ada.reduce((a, b) => a + b, 0) / ada.length : null;
};

// Angka leger satu kelas, dipakai bersama oleh Excel dan cetak leger supaya angkanya pasti sama.
export function dataLeger(k: RaporKelas) {
	// Kolom mapel = gabungan semua yang muncul di kelas ini, urut seperti di rapor.
	const mapel = new Map<string, string>();
	k.siswa.forEach(s => s.kelompok.forEach(g => g.mapel.forEach(m => mapel.set(m.kode, m.singkat || m.nama))));
	const kode = [...mapel.keys()];
	const nilai = k.siswa.map((s) => {
		const of = new Map(s.kelompok.flatMap(g => g.mapel).map(m => [m.kode, m.nilai]));
		return kode.map(x => of.get(x) ?? null);
	});
	const jumlah = nilai.map(v => v.reduce<number>((a, b) => a + (b ?? 0), 0));
	const rataSiswa = nilai.map(rataDari);
	// Ekskul = gabungan ekskul yang diikuti siswa kelas ini (urut nama); isinya predikat.
	const ekskul = [...new Set(k.siswa.flatMap(s => s.ekskul.map(x => x.nama)))].sort((a, b) => a.localeCompare(b, "id"));
	return {
		ekskul,
		predikat: k.siswa.map((s) => {
			const of = new Map(s.ekskul.map(x => [x.nama, x.predikat]));
			return ekskul.map(n => of.get(n) || null);
		}),
		hadir: k.siswa.map(s => [s.sakit, s.izin, s.alpa]),
		mapel: kode.map(x => ({ kode: x, singkat: mapel.get(x)! })),
		nilai,
		jumlah,
		rataSiswa,
		rank: peringkat(rataSiswa),
		rataMapel: kode.map((_, j) => rataDari(nilai.map(v => v[j]!))),
		rataJumlah: rataDari(jumlah),
		rataRata: rataDari(rataSiswa)
	};
}

export function sheetLeger(k: RaporKelas): XLSX.WorkSheet {
	const { mapel, nilai, jumlah, rataSiswa, rank, ekskul, predikat, hadir } = dataLeger(k);
	const kode = mapel.map(m => m.kode);
	const n = kode.length;
	const cJml = 2 + n;
	const [cRata, cRank] = [cJml + 1, cJml + 2];
	// Sesudah peringkat: ketidakhadiran (S, I, A) lalu predikat tiap ekskul.
	const cAkhir = cRank + 3 + ekskul.length;

	const R0 = 7; // baris judul tabel (0-based)
	const r1 = R0 + 1;
	const rN = R0 + k.siswa.length;
	const rentang = (c: number, abs = "") => `${abs}${kolom(c)}${abs}${r1 + 1}:${abs}${kolom(c)}${abs}${rN + 1}`;
	const semester = `${k.semesterKe === 1 ? "Ganjil" : "Genap"} ${k.tahunAjaran}`;

	const baris: Sel[][] = [
		["LEGER NILAI RAPOR"],
		[k.sekolah.nama.toUpperCase()],
		[],
		["Kelas", null, `: ${k.kelas.nama}`],
		["Wali Kelas", null, `: ${k.wali?.nama ?? "-"}`],
		["Semester", null, `: ${semester}`],
		[],
		["No", "Nama Siswa", ...mapel.map(m => m.singkat), "Jumlah", "Rata-rata", "Peringkat", "S", "I", "A", ...ekskul]
	];
	k.siswa.forEach((s, i) => {
		const r = r1 + i + 1; // nomor baris Excel
		const ada = nilai[i]!.filter((x): x is number => x !== null);
		baris.push([
			i + 1,
			s.nama,
			...nilai[i]!,
			{ f: `SUM(C${r}:${kolom(cJml - 1)}${r})`, v: ada.reduce((a, b) => a + b, 0) },
			rataSiswa[i] === null ? null : { f: `AVERAGE(C${r}:${kolom(cJml - 1)}${r})`, v: bulat2(rataSiswa[i]!) },
			rank[i] === null ? null : { f: `RANK(${kolom(cRata)}${r},${rentang(cRata, "$")})`, v: rank[i]! },
			...hadir[i]!,
			...predikat[i]!
		]);
	});
	const rataKelas = (c: number, vs: (number | null)[]) => {
		const ada = vs.filter((x): x is number => x !== null);
		return ada.length ? { f: `AVERAGE(${rentang(c)})`, v: bulat2(ada.reduce((a, b) => a + b, 0) / ada.length) } : null;
	};
	baris.push([
		"Rata-rata Kelas",
		null,
		...kode.map((_, j) => rataKelas(2 + j, nilai.map(v => v[j]!))),
		rataKelas(cJml, jumlah),
		rataKelas(cRata, rataSiswa),
		null,
		...Array.from({ length: cAkhir - cRank }, () => null)
	]);
	const rKaki = rN + 1;

	// Tanda tangan: kepala sekolah di kiri, wali kelas di kanan.
	baris.push([]);
	const gayaTtd = tandaTangan(baris, baris.length, [1, ["Mengetahui,", "Kepala Sekolah"], k.kepsek], [Math.max(cAkhir - 3, 3), ["", "Wali Kelas"], k.wali]);
	const ws = lembar(baris);
	gabung(ws, 0, 0, 0, cAkhir);
	gabung(ws, 1, 0, 1, cAkhir);
	gaya(ws, 0, 0, 1, 0, G.judul);
	for (let r = 3; r <= 5; r++) {
		gabung(ws, r, 0, r, 1);
		gaya(ws, r, 0, r, 2, G.tebal);
	}
	gaya(ws, R0, 0, R0, cAkhir, G.kepala);
	gaya(ws, r1, 0, rN, 0, G.angka);
	gaya(ws, r1, 1, rN, 1, G.isi);
	gaya(ws, r1, 2, rN, cJml, G.angka);
	gaya(ws, r1, cRata, rN, cRata, G.angka, "0.00");
	gaya(ws, r1, cRank, rN, cAkhir, G.angka);
	gabung(ws, rKaki, 0, rKaki, 1);
	gaya(ws, rKaki, 0, rKaki, cAkhir, G.kaki, "0.00");
	gayaTtd(ws);
	ws["!cols"] = [{ wch: 5 }, { wch: 32 }, ...kode.map(() => ({ wch: 10 })), { wch: 9 }, { wch: 10 }, { wch: 10 }, { wch: 5 }, { wch: 5 }, { wch: 5 }, ...ekskul.map(() => ({ wch: 12 }))];
	ws["!rows"] = [];
	ws["!rows"][R0] = { hpt: 32 };
	return ws;
}

export function buildLeger(kelas: RaporKelas[]): Uint8Array {
	const wb = XLSX.utils.book_new();
	for (const k of kelas)
		XLSX.utils.book_append_sheet(wb, sheetLeger(k), sheetName(k.kelas.nama));
	return tulis(wb);
}
