import type { Penanda } from "~/composables/useRapor";
import type { Sel } from "./excelGaya";
import { bulat2, G, gabung, gaya, kolom, lembar, tandaTangan, tulis, XLSX } from "./excelGaya";
import { sheetName } from "./nilaiExcel";

// Laporan Pencapaian Target Kurikulum dan Daya Serap. Target tiap mapel 100%; daya serap = rata-rata
// nilai rapor kelas ÷ target × 100. Rata-rata diambil otomatis dari nilai rapor, kecuali admin
// mengisi nilai manual (manual menang; dikosongkan = kembali otomatis).

export const TARGET = 100;

export interface SerapMapel { kode: string, mapel: string, singkat: string, otomatis: number | null, manual: number | null, keterangan: string }
export interface SerapKelas { rombelId: string, nama: string, wali: Penanda | null, mapel: SerapMapel[] }
export interface SerapInfo { sekolah: string, semester: string, tahunAjaran: string, kepsek: Penanda | null, tempatTanggal: string }

export const nilaiDipakai = (m: SerapMapel) => m.manual ?? m.otomatis;
export const dayaSerap = (m: SerapMapel) => {
	const n = nilaiDipakai(m);
	return n === null ? null : bulat2(n / TARGET * 100);
};

const rata = (xs: (number | null)[]) => {
	const ada = xs.filter((x): x is number => x !== null);
	return ada.length ? bulat2(ada.reduce((a, b) => a + b, 0) / ada.length) : null;
};
const jumlah = (xs: (number | null)[]) => bulat2(xs.reduce<number>((a, b) => a + (b ?? 0), 0));

export function sheetKelas(info: SerapInfo, k: SerapKelas): XLSX.WorkSheet {
	const R0 = 8;
	const r1 = R0 + 1;
	const rN = R0 + k.mapel.length;
	const ex = (r: number) => r + 1;
	const baris: Sel[][] = [
		["LAPORAN PENCAPAIAN TARGET KURIKULUM"],
		["DAN DAYA SERAP"],
		[],
		["Nama Sekolah", null, `: ${info.sekolah}`],
		["Kelas", null, `: ${k.nama}`],
		["Semester", null, `: ${info.semester}`],
		["Tahun Ajaran", null, `: ${info.tahunAjaran}`],
		[],
		["NO", "MATA PELAJARAN", "TARGET KURIKULUM (%)", "RATA-RATA NILAI RAPOR", "DAYA SERAP (%)", "KETERANGAN"]
	];
	k.mapel.forEach((m, i) => {
		const r = ex(r1 + i);
		const n = nilaiDipakai(m);
		baris.push([i + 1, m.mapel, TARGET, n, n === null ? null : { f: `D${r}/C${r}*100`, v: dayaSerap(m)! }, m.keterangan || null]);
	});
	const sel = (c: string, fn: "SUM" | "AVERAGE", v: number | null) =>
		v === null ? null : { f: `${fn}(${c}${ex(r1)}:${c}${ex(rN)})`, v };
	const nilai = k.mapel.map(nilaiDipakai);
	const serap = k.mapel.map(dayaSerap);
	baris.push(
		["JUMLAH", null, sel("C", "SUM", TARGET * k.mapel.length), sel("D", "SUM", jumlah(nilai)), sel("E", "SUM", jumlah(serap)), null],
		["RATA-RATA", null, sel("C", "AVERAGE", TARGET), sel("D", "AVERAGE", rata(nilai)), sel("E", "AVERAGE", rata(serap)), null],
		[]
	);
	const rT = baris.length;
	const gayaTtd = tandaTangan(baris, rT, [1, ["Mengetahui,", "Kepala Sekolah"], info.kepsek], [4, [info.tempatTanggal, "Guru Kelas"], k.wali]);
	const ws = lembar(baris);
	gayaTtd(ws);

	gabung(ws, 0, 0, 0, 5);
	gabung(ws, 1, 0, 1, 5);
	gaya(ws, 0, 0, 1, 0, G.judul);
	for (let r = 3; r <= 6; r++) {
		gabung(ws, r, 0, r, 1);
		gaya(ws, r, 0, r, 2, G.tebal);
	}
	gaya(ws, R0, 0, R0, 5, G.kepala);
	gaya(ws, r1, 0, rN, 0, G.angka);
	gaya(ws, r1, 1, rN, 1, G.isi);
	gaya(ws, r1, 2, rN, 4, G.angka, "0.00");
	gaya(ws, r1, 2, rN, 2, G.angka);
	gaya(ws, r1, 5, rN, 5, G.isi);
	for (const r of [rN + 1, rN + 2]) {
		gabung(ws, r, 0, r, 1);
		gaya(ws, r, 0, r, 5, G.kaki, "0.00");
	}
	ws["!cols"] = [{ wch: 5 }, { wch: 34 }, { wch: 13 }, { wch: 13 }, { wch: 13 }, { wch: 22 }];
	ws["!rows"] = [];
	ws["!rows"][R0] = { hpt: 32 };
	return ws;
}

// Rekap semua kelas: tabel A target (%), tabel B rata-rata nilai. Baris = kelas, kolom = mapel.
// Rata-rata baris dibagi jumlah mapel yang dimiliki kelas itu; rata-rata kolom dibagi jumlah kelas
// yang punya mapel itu (sel kosong tidak dihitung).
export function sheetRekap(info: SerapInfo, kelas: SerapKelas[]): XLSX.WorkSheet {
	const mapel = new Map<string, string>();
	kelas.forEach(k => k.mapel.forEach(m => mapel.has(m.kode) || mapel.set(m.kode, m.singkat || m.mapel)));
	const kode = [...mapel.keys()];
	const cJml = 2 + kode.length;
	const cRata = cJml + 1;
	const ex = (r: number) => r + 1;
	const baris: Sel[][] = [
		["REKAP PENCAPAIAN TARGET KURIKULUM DAN DAYA SERAP"],
		[`${info.sekolah.toUpperCase()} · SEMESTER ${info.semester.toUpperCase()} ${info.tahunAjaran}`],
		[]
	];
	const tabel: { r0: number, rN: number }[] = [];
	const susun = (judul: string, isi: (m: SerapMapel) => number | null) => {
		baris.push([judul]);
		const r0 = baris.length;
		baris.push(["NO", "KELAS", ...kode.map(x => mapel.get(x)!), "JUMLAH", "RATA-RATA"]);
		const kolomNilai: (number | null)[][] = kode.map(() => []);
		kelas.forEach((k, i) => {
			const r = ex(baris.length);
			const of = new Map(k.mapel.map(m => [m.kode, isi(m)]));
			const vs = kode.map(x => of.get(x) ?? null);
			vs.forEach((v, j) => kolomNilai[j]!.push(v));
			const ada = vs.filter(v => v !== null).length;
			baris.push([
				i + 1,
				k.nama,
				...vs,
				{ f: `SUM(C${r}:${kolom(cJml - 1)}${r})`, v: jumlah(vs) },
				ada ? { f: `${kolom(cJml)}${r}/COUNT(C${r}:${kolom(cJml - 1)}${r})`, v: rata(vs)! } : null
			]);
		});
		const rA = ex(r0 + 1);
		const rB = ex(baris.length - 1);
		const av = (c: number, v: number | null) => v === null ? null : { f: `AVERAGE(${kolom(c)}${rA}:${kolom(c)}${rB})`, v };
		baris.push(["RATA-RATA", null, ...kolomNilai.map((vs, j) => av(2 + j, rata(vs))), null, null]);
		tabel.push({ r0, rN: baris.length - 1 });
		baris.push([]);
	};
	susun("A. TARGET KURIKULUM (%)", m => (nilaiDipakai(m) === null ? null : TARGET));
	susun("B. RATA-RATA NILAI RAPOR / DAYA SERAP (%)", nilaiDipakai);
	baris.push(["Keterangan: rata-rata nilai rapor tiap mata pelajaran per kelas; target kurikulum 100%."], []);
	const rT = baris.length;
	const kanan = Math.max(cJml - 1, 4);
	const gayaTtd = tandaTangan(baris, rT, [1, ["Mengetahui,", "Pengawas SD Kecamatan"], null], [kanan, [info.tempatTanggal, "Kepala Sekolah"], info.kepsek]);
	const ws = lembar(baris);
	gayaTtd(ws);

	gabung(ws, 0, 0, 0, cRata);
	gabung(ws, 1, 0, 1, cRata);
	gaya(ws, 0, 0, 0, 0, G.judul);
	gaya(ws, 1, 0, 1, 0, { ...G.tengah, font: G.tebal.font });
	for (const { r0, rN } of tabel) {
		gaya(ws, r0 - 1, 0, r0 - 1, 0, G.tebal);
		gaya(ws, r0, 0, r0, cRata, G.kepala);
		gaya(ws, r0 + 1, 0, rN - 1, 0, G.angka);
		gaya(ws, r0 + 1, 1, rN - 1, 1, G.isi);
		gaya(ws, r0 + 1, 2, rN - 1, cRata, G.angka, "0.00");
		gabung(ws, rN, 0, rN, 1);
		gaya(ws, rN, 0, rN, cRata, G.kaki, "0.00");
	}
	ws["!cols"] = [{ wch: 5 }, { wch: 14 }, ...kode.map(() => ({ wch: 9 })), { wch: 10 }, { wch: 11 }];
	return ws;
}

export function buildTarafSerap(info: SerapInfo, kelas: SerapKelas[]): Uint8Array {
	const wb = XLSX.utils.book_new();
	for (const k of kelas)
		XLSX.utils.book_append_sheet(wb, sheetKelas(info, k), sheetName(k.nama));
	XLSX.utils.book_append_sheet(wb, sheetRekap(info, kelas), "REKAP");
	return tulis(wb);
}
