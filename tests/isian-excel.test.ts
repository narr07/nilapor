import type { EkskulIsian, KelasIsian } from "../app/utils/isianExcel";
import { describe, expect, it } from "bun:test";
import * as XLSX from "xlsx";
import { bacaNaik, bacaPredikat, buildEkskulWorkbook, buildWalasWorkbook, namaSheet, readEkskulWorkbook, readWalasWorkbook } from "../app/utils/isianExcel";

// Ubah sel di workbook hasil template, seperti guru mengisi di Excel.
function isi(bytes: Uint8Array, sheet: string, ubah: Record<string, unknown>) {
	const wb = XLSX.read(bytes, { type: "array" });
	const ws = wb.Sheets[sheet]!;
	for (const [sel, v] of Object.entries(ubah))
		XLSX.utils.sheet_add_aoa(ws, [[v]], { origin: sel });
	return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

const siswa = (id: string, nama: string, nisn: string | null) => ({ pesertaDidikId: id, nama, nisn, jenisKelamin: "L", sakit: null, izin: null, alpa: null, catatan: "", naik: null });

const kelas: KelasIsian[] = [
	{ rombelId: "r4", nama: "Kelas 4", tingkat: 4, siswa: [siswa("a", "BUDI SANTOSO", "001"), { ...siswa("b", "ANI", null), sakit: 2, catatan: "Lama" }] },
	{ rombelId: "r6", nama: "Kelas 6", tingkat: 6, siswa: [siswa("c", "CICI", "003")] }
];

describe("template Kelengkapan Rapor", () => {
	it("membaca kehadiran, catatan, dan kenaikan; sel kosong tidak mengubah", () => {
		const t = buildWalasWorkbook(kelas, true);
		// Kolom: A No, B NISN, C Nama, D Sakit, E Izin, F Alpa, G Catatan, H Naik. Baris 3 = siswa pertama.
		let data = isi(t, "Kelas 4", { D3: 1, E3: 0, F3: 0, G3: "{nama} rajin.", H3: "Naik ke kelas 5", H4: "tinggal" });
		data = isi(new Uint8Array(data), "Kelas 6", { H3: "Lulus" });
		const { hasil, ditolak } = readWalasWorkbook(data, kelas, true);
		expect(ditolak).toEqual([]);
		const r4 = hasil.find(h => h.rombelId === "r4")!.siswa;
		expect(r4.find(s => s.pesertaDidikId === "a")).toMatchObject({ sakit: 1, izin: 0, alpa: 0, catatan: "Budi rajin.", naik: 1 });
		// Ani: sakit & catatan lama tetap, hanya kenaikan yang berubah.
		expect(r4.find(s => s.pesertaDidikId === "b")).toMatchObject({ sakit: 2, catatan: "Lama", naik: 0 });
		expect(hasil.find(h => h.rombelId === "r6")!.siswa[0]).toMatchObject({ naik: 1 });
	});

	it("tanda - mengosongkan, angka salah dan siswa asing ditolak", () => {
		const t = buildWalasWorkbook(kelas, false);
		const data = isi(t, "Kelas 4", { D4: "-", G4: "-", E3: "lima", A5: 3, B5: "999", C5: "ORANG LAIN" });
		const { hasil, ditolak } = readWalasWorkbook(data, kelas, false);
		expect(hasil[0]!.siswa).toEqual([expect.objectContaining({ pesertaDidikId: "b", sakit: null, catatan: "" })]);
		expect(ditolak).toHaveLength(2);
	});

	it("tanpa perubahan = tidak ada yang disimpan", () => {
		const { hasil, sheetTerbaca } = readWalasWorkbook(buildWalasWorkbook(kelas, true).buffer as ArrayBuffer, kelas, true);
		expect(sheetTerbaca).toBe(2);
		expect(hasil).toEqual([]);
	});
});

describe("template Nilai Ekskul", () => {
	const ekskul: EkskulIsian[] = [{
		rombelId: "e1",
		nama: "Pramuka",
		anggota: [
			{ pesertaDidikId: "a", nama: "BUDI", nisn: "001", kelas: "4", predikat: null, keterangan: "" },
			{ pesertaDidikId: "b", nama: "ANI", nisn: "002", kelas: "5", predikat: "B", keterangan: "Rajin" }
		]
	}];

	it("membaca predikat kode atau nama, keterangan opsional", () => {
		// Kolom: A No, B NISN, C Nama, D Kelas, E Predikat, F Keterangan.
		const data = isi(buildEkskulWorkbook(ekskul), "Pramuka", { E3: "sangat baik", E4: "X", F4: "-" });
		const { hasil, ditolak } = readEkskulWorkbook(data, ekskul);
		expect(hasil[0]!.anggota).toEqual([
			expect.objectContaining({ pesertaDidikId: "a", predikat: "SB", keterangan: "" }),
			expect.objectContaining({ pesertaDidikId: "b", predikat: "B", keterangan: "" })
		]);
		expect(ditolak).toHaveLength(1);
	});
});

describe("pembantu", () => {
	it("nama sheet unik dan pengenal isian", () => {
		expect(namaSheet(["Kelas 4", "Kelas 4", "Petunjuk"])).toEqual(["Kelas 4", "Kelas 4 (2)", "Petunjuk (2)"]);
		expect([bacaNaik("Naik"), bacaNaik("tidak lulus"), bacaNaik("Tinggal di kelas 3"), bacaNaik(1), bacaNaik("?")]).toEqual([1, 0, 0, 1, undefined]);
		expect([bacaPredikat("sb"), bacaPredikat("Cukup"), bacaPredikat("A")]).toEqual(["SB", "C", undefined]);
	});
});
