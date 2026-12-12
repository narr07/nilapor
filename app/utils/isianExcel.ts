import type { Predikat } from "./ekskul";
import type { IsianWalas } from "./walas";
import * as XLSX from "xlsx";
import { KETERANGAN_MAX, PREDIKAT } from "./ekskul";
import { sheetName } from "./nilaiExcel";
import { CATATAN_MAX, HARI_MAX, isiTemplate, TEMPLATE_CATATAN } from "./walas";

// Template Excel untuk isian rapor selain deskripsi nilai: Kelengkapan Rapor (kehadiran, catatan
// wali kelas, kenaikan) dan Nilai Ekstrakurikuler. Satu sheet per kelas / per ekskul. Baris ke-2
// berisi kunci kolom, jadi urutan kolom boleh diubah. Sel kosong = isian lama tidak berubah;
// tanda "-" = kosongkan isian itu.

const KOSONGKAN = "-";

// Nama sheet unik (Excel membatasi 31 huruf dan menolak nama ganda).
export function namaSheet(nama: string[]): string[] {
	const pakai = new Set<string>(["petunjuk"]);
	return nama.map((n) => {
		const dasar = sheetName(n.trim() || "Sheet");
		let hasil = dasar;
		for (let i = 2; pakai.has(hasil.toLowerCase()); i++)
			hasil = `${dasar.slice(0, 31 - ` (${i})`.length)} (${i})`;
		pakai.add(hasil.toLowerCase());
		return hasil;
	});
}

const teks = (v: unknown) => String(v ?? "").trim();
const rapat = (v: unknown) => teks(v).toLowerCase().replace(/\s+/g, " ");

interface Baris { nisn: string | null, nama: string }

// Cocokkan baris Excel ke siswa: NISN dulu, lalu nama persis (hanya kalau namanya tidak kembar).
function pencocok<T extends Baris>(siswa: T[]) {
	const perNisn = new Map(siswa.filter(s => s.nisn).map(s => [s.nisn!, s]));
	const perNama = new Map<string, T[]>();
	for (const s of siswa)
		perNama.set(rapat(s.nama), [...(perNama.get(rapat(s.nama)) ?? []), s]);
	return (nisn: string, nama: string): T | "kembar" | undefined => {
		if (nisn && perNisn.has(nisn))
			return perNisn.get(nisn);
		const calon = perNama.get(rapat(nama)) ?? [];
		if (calon.length > 1)
			return "kembar";
		return calon[0];
	};
}

function bacaSheet(ws: XLSX.WorkSheet) {
	const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, blankrows: false, raw: true });
	const kunci = (rows[1] ?? []).map(v => teks(v).toLowerCase());
	const kolom = (k: string) => kunci.indexOf(k);
	return { baris: rows.slice(2), kolom };
}

function tulisSheet(wb: XLSX.WorkBook, nama: string, judul: string[], kunci: string[], isi: unknown[][], lebar: number[]) {
	const ws = XLSX.utils.aoa_to_sheet([judul, kunci, ...isi]);
	ws["!cols"] = lebar.map(wch => ({ wch }));
	XLSX.utils.book_append_sheet(wb, ws, nama);
}

function tulisPetunjuk(wb: XLSX.WorkBook, baris: string[][]) {
	const ws = XLSX.utils.aoa_to_sheet(baris);
	ws["!cols"] = [{ wch: 28 }, { wch: 110 }];
	XLSX.utils.book_append_sheet(wb, ws, "Petunjuk");
}

const bytes = (wb: XLSX.WorkBook) => new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));

// ================= Kelengkapan Rapor (wali kelas) =================

export interface KelasIsian { rombelId: string, nama: string, tingkat: number, siswa: IsianWalas[] }

const labelNaik = (tingkat: number, v: number | null) =>
	v === null ? "" : tingkat >= 6 ? (v ? "Lulus" : "Tidak lulus") : (v ? "Naik" : "Tinggal");

// "Naik", "Naik ke kelas 5", "Lulus", "Ya", 1 → 1. "Tinggal", "Tidak naik", "Tidak lulus", 0 → 0.
export function bacaNaik(v: unknown): number | undefined {
	const t = rapat(v);
	if (/^(0|tidak|tinggal|belum naik)/.test(t))
		return 0;
	if (/^(1|naik|lulus|ya)/.test(t))
		return 1;
	return undefined;
}

export function buildWalasWorkbook(kelas: KelasIsian[], genap: boolean): Uint8Array {
	const wb = XLSX.utils.book_new();
	const nama = namaSheet(kelas.map(k => k.nama));
	kelas.forEach((k, i) => {
		const akhir = k.tingkat >= 6;
		const judul = ["No", "NISN", "Nama", "Sakit (hari)", "Izin (hari)", "Tanpa Keterangan (hari)", "Catatan Wali Kelas"];
		const kunci = ["no", "nisn", "nama", "sakit", "izin", "alpa", "catatan"];
		if (genap) {
			judul.push(akhir ? "Kelulusan (Lulus / Tidak lulus)" : "Kenaikan (Naik / Tinggal)");
			kunci.push("naik");
		}
		const isi = k.siswa.map((s, n) => [
			n + 1,
			s.nisn ?? "",
			s.nama,
			s.sakit ?? "",
			s.izin ?? "",
			s.alpa ?? "",
			s.catatan,
			...(genap ? [labelNaik(k.tingkat, s.naik)] : [])
		]);
		tulisSheet(wb, nama[i]!, judul, kunci, isi, [4, 12, 30, 8, 8, 12, 70, ...(genap ? [26] : [])]);
	});
	tulisPetunjuk(wb, [
		["Cara mengisi", "Satu sheet untuk satu kelas. Jangan ubah nama sheet, baris ke-2 (kunci kolom), NISN, dan nama siswa."],
		["Kehadiran", `Jumlah hari, angka 0 sampai ${HARI_MAX}. Isi 0 kalau siswa selalu hadir.`],
		["Catatan", `Paling banyak ${CATATAN_MAX} huruf. Tulis {nama} untuk diganti nama panggilan siswa, contoh kalimat ada di bawah.`],
		...(genap ? [["Kenaikan", "Naik atau Tinggal. Untuk kelas 6: Lulus atau Tidak lulus."]] : []),
		["Sel kosong", "Isian yang sudah ada di aplikasi tidak berubah."],
		["Tanda -", "Mengosongkan isian itu di aplikasi."],
		[],
		["Contoh catatan", ""],
		...TEMPLATE_CATATAN.map(t => [t.label, t.teks])
	]);
	return bytes(wb);
}

export interface HasilWalas { rombelId: string, siswa: IsianWalas[] }

// Hasil hanya berisi siswa yang isiannya berubah, sudah digabung dengan isian lama.
export function readWalasWorkbook(data: ArrayBuffer, kelas: KelasIsian[], genap: boolean) {
	const wb = XLSX.read(data, { type: "array" });
	const nama = namaSheet(kelas.map(k => k.nama));
	const hasil: HasilWalas[] = [];
	const ditolak: string[] = [];
	let sheetTerbaca = 0;
	kelas.forEach((k, i) => {
		const ws = wb.Sheets[nama[i]!];
		if (!ws)
			return;
		sheetTerbaca++;
		const { baris, kolom } = bacaSheet(ws);
		const cari = pencocok(k.siswa);
		const ubah = new Map<string, IsianWalas>();
		for (const r of baris) {
			const nisn = teks(r[kolom("nisn")]);
			const namaSiswa = teks(r[kolom("nama")]);
			if (!nisn && !namaSiswa)
				continue;
			const s = cari(nisn, namaSiswa);
			if (s === "kembar") {
				ditolak.push(`${k.nama}: ${namaSiswa} ada lebih dari satu, isi NISN-nya`);
				continue;
			}
			if (!s) {
				ditolak.push(`${k.nama}: ${namaSiswa || nisn} bukan siswa kelas ini`);
				continue;
			}
			const baru: IsianWalas = { ...(ubah.get(s.pesertaDidikId) ?? s) };
			for (const h of ["sakit", "izin", "alpa"] as const) {
				const v = r[kolom(h)];
				if (kolom(h) < 0 || teks(v) === "")
					continue;
				if (teks(v) === KOSONGKAN) {
					baru[h] = null;
					continue;
				}
				const n = Number(v);
				if (Number.isInteger(n) && n >= 0 && n <= HARI_MAX)
					baru[h] = n;
				else
					ditolak.push(`${k.nama}: ${s.nama} ${h} "${teks(v)}" (harus angka 0–${HARI_MAX})`);
			}
			const c = teks(r[kolom("catatan")]);
			if (kolom("catatan") >= 0 && c) {
				const isi = c === KOSONGKAN ? "" : isiTemplate(c, s.nama);
				if (isi.length > CATATAN_MAX)
					ditolak.push(`${k.nama}: ${s.nama} catatan dipotong menjadi ${CATATAN_MAX} huruf`);
				baru.catatan = isi.slice(0, CATATAN_MAX);
			}
			const nk = r[kolom("naik")];
			if (kolom("naik") >= 0 && teks(nk)) {
				if (!genap) {
					ditolak.push(`${k.nama}: kenaikan kelas hanya diisi di semester genap`);
				}
				else if (teks(nk) === KOSONGKAN) {
					baru.naik = null;
				}
				else {
					const v = bacaNaik(nk);
					if (v === undefined)
						ditolak.push(`${k.nama}: ${s.nama} kenaikan "${teks(nk)}" tidak dikenali`);
					else
						baru.naik = v;
				}
			}
			const berubah = baru.sakit !== s.sakit || baru.izin !== s.izin || baru.alpa !== s.alpa
				|| baru.catatan !== s.catatan || baru.naik !== s.naik;
			if (berubah)
				ubah.set(s.pesertaDidikId, baru);
			else
				ubah.delete(s.pesertaDidikId);
		}
		if (ubah.size)
			hasil.push({ rombelId: k.rombelId, siswa: [...ubah.values()] });
	});
	return { hasil, ditolak: [...new Set(ditolak)], sheetTerbaca };
}

// ================= Nilai Ekstrakurikuler =================

export interface AnggotaEkskul {
	pesertaDidikId: string
	nama: string
	nisn: string | null
	kelas: string | null
	predikat: Predikat | null
	keterangan: string
}
export interface EkskulIsian { rombelId: string, nama: string, anggota: AnggotaEkskul[] }

// "SB", "sb", "Sangat Baik" → "SB".
export function bacaPredikat(v: unknown): Predikat | undefined {
	const t = rapat(v);
	return PREDIKAT.find(p => p.value.toLowerCase() === t || p.label.toLowerCase() === t)?.value;
}

export function buildEkskulWorkbook(ekskul: EkskulIsian[]): Uint8Array {
	const wb = XLSX.utils.book_new();
	const nama = namaSheet(ekskul.map(e => e.nama));
	ekskul.forEach((e, i) => {
		const isi = e.anggota.map((s, n) => [n + 1, s.nisn ?? "", s.nama, s.kelas ?? "", s.predikat ?? "", s.keterangan]);
		tulisSheet(wb, nama[i]!, ["No", "NISN", "Nama", "Kelas", "Predikat (SB/B/C/K)", "Keterangan (opsional)"], ["no", "nisn", "nama", "kelas", "predikat", "keterangan"], isi, [4, 12, 30, 12, 18, 70]);
	});
	tulisPetunjuk(wb, [
		["Cara mengisi", "Satu sheet untuk satu ekskul. Jangan ubah nama sheet, baris ke-2 (kunci kolom), NISN, dan nama siswa."],
		["Predikat", PREDIKAT.map(p => `${p.value} = ${p.label}`).join(", ")],
		["Keterangan", `Boleh dikosongkan: rapor memakai kalimat otomatis dari predikat. Paling banyak ${KETERANGAN_MAX} huruf.`],
		["Sel kosong", "Isian yang sudah ada di aplikasi tidak berubah."],
		["Tanda -", "Mengosongkan isian itu di aplikasi."]
	]);
	return bytes(wb);
}

export interface HasilEkskul { rombelId: string, anggota: AnggotaEkskul[] }

export function readEkskulWorkbook(data: ArrayBuffer, ekskul: EkskulIsian[]) {
	const wb = XLSX.read(data, { type: "array" });
	const nama = namaSheet(ekskul.map(e => e.nama));
	const hasil: HasilEkskul[] = [];
	const ditolak: string[] = [];
	let sheetTerbaca = 0;
	ekskul.forEach((e, i) => {
		const ws = wb.Sheets[nama[i]!];
		if (!ws)
			return;
		sheetTerbaca++;
		const { baris, kolom } = bacaSheet(ws);
		const cari = pencocok(e.anggota);
		const ubah = new Map<string, AnggotaEkskul>();
		for (const r of baris) {
			const nisn = teks(r[kolom("nisn")]);
			const namaSiswa = teks(r[kolom("nama")]);
			if (!nisn && !namaSiswa)
				continue;
			const s = cari(nisn, namaSiswa);
			if (s === "kembar") {
				ditolak.push(`${e.nama}: ${namaSiswa} ada lebih dari satu, isi NISN-nya`);
				continue;
			}
			if (!s) {
				ditolak.push(`${e.nama}: ${namaSiswa || nisn} bukan anggota ekskul ini`);
				continue;
			}
			const baru: AnggotaEkskul = { ...(ubah.get(s.pesertaDidikId) ?? s) };
			const p = teks(r[kolom("predikat")]);
			if (kolom("predikat") >= 0 && p) {
				const v = p === KOSONGKAN ? null : bacaPredikat(p);
				if (v === undefined)
					ditolak.push(`${e.nama}: ${s.nama} predikat "${p}" (harus SB, B, C, atau K)`);
				else
					baru.predikat = v;
			}
			const ket = teks(r[kolom("keterangan")]);
			if (kolom("keterangan") >= 0 && ket) {
				const isi = ket === KOSONGKAN ? "" : ket;
				if (isi.length > KETERANGAN_MAX)
					ditolak.push(`${e.nama}: ${s.nama} keterangan dipotong menjadi ${KETERANGAN_MAX} huruf`);
				baru.keterangan = isi.slice(0, KETERANGAN_MAX);
			}
			if (baru.predikat !== s.predikat || baru.keterangan !== s.keterangan)
				ubah.set(s.pesertaDidikId, baru);
			else
				ubah.delete(s.pesertaDidikId);
		}
		if (ubah.size)
			hasil.push({ rombelId: e.rombelId, anggota: [...ubah.values()] });
	});
	return { hasil, ditolak: [...new Set(ditolak)], sheetTerbaca };
}
