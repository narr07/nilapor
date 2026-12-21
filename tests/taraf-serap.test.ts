import type { RaporKelas } from "../app/composables/useRapor";
import type { SerapKelas } from "../app/utils/tarafSerap";
import { describe, expect, it } from "bun:test";
import * as XLSX from "xlsx-js-style";
import { peringkat } from "../app/utils/excelGaya";
import { buildLeger } from "../app/utils/legerExcel";
import { buildTarafSerap, dayaSerap } from "../app/utils/tarafSerap";

const m = (kode: string, otomatis: number | null, manual: number | null = null) => ({ kode, mapel: kode, singkat: kode, otomatis, manual, keterangan: "" });
const info = { sekolah: "SD Contoh", semester: "Ganjil", tahunAjaran: "2026/2027", kepsek: { nama: "Kepala", nip: "1" }, tempatTanggal: "Teja, 20 Desember 2026" };

describe("taraf serap", () => {
	it("manual menang, kosong kembali ke otomatis", () => {
		expect(dayaSerap(m("A", 84.5))).toBe(84.5);
		expect(dayaSerap(m("A", 84.5, 90))).toBe(90);
		expect(dayaSerap(m("A", null))).toBeNull();
	});

	it("sheet kelas dan rekap berisi rumus yang benar", () => {
		const kelas: SerapKelas[] = [
			{ rombelId: "1", nama: "Kelas 1", wali: { nama: "Wali", nip: null }, mapel: [m("PP", 80), m("MTK", 90, 88)] },
			{ rombelId: "2", nama: "Kelas 2", wali: null, mapel: [m("PP", 70), m("ING", 60)] }
		];
		const wb = XLSX.read(buildTarafSerap(info, kelas), { type: "array" });
		expect(wb.SheetNames).toEqual(["Kelas 1", "Kelas 2", "REKAP"]);
		const k1 = wb.Sheets["Kelas 1"]!;
		expect(k1.D11?.v).toBe(88); // MTK manual
		expect(k1.E11?.f).toBe("D11/C11*100");
		expect(k1.D13?.f).toBe("AVERAGE(D10:D11)");
		expect(k1.D13?.v).toBe(84);
		const r = wb.Sheets.REKAP!;
		// Tabel B: baris Kelas 2 punya PP dan ING saja; rata-rata dibagi 2 mapel.
		const isi = XLSX.utils.sheet_to_json<unknown[]>(r, { header: 1, defval: null });
		const k2 = isi.filter(b => b[1] === "Kelas 2").at(-1)!;
		expect(k2.slice(2)).toEqual([70, "", 60, 130, 65]); // "" = sel kosong bergaris
	});
});

describe("leger", () => {
	it("peringkat kompetisi seperti RANK Excel", () => {
		expect(peringkat([90, 85, 90, null, 80])).toEqual([1, 3, 1, null, 4]);
	});

	it("jumlah, rata-rata, dan peringkat per siswa", () => {
		const siswa = (id: string, nama: string, a: number, b: number) => ({ id, nama, sakit: 1, izin: null, alpa: 0, ekskul: [{ nama: "Pramuka", predikat: "B", keterangan: "" }], kelompok: [{ mapel: [{ kode: "A", nama: "A", singkat: "A", nilai: a, capaian: "" }, { kode: "B", nama: "B", singkat: "B", nilai: b, capaian: "" }] }] });
		const kelas = {
			sekolah: { nama: "SD Contoh" },
			kepsek: null,
			wali: { nama: "Wali", nip: "2" },
			kelas: { nama: "Kelas 5" },
			semesterKe: 1,
			tahunAjaran: "2026/2027",
			siswa: [siswa("1", "ANI", 80, 90), siswa("2", "BUDI", 90, 90)]
		} as unknown as RaporKelas;
		const ws = XLSX.read(buildLeger([kelas]), { type: "array" }).Sheets["Kelas 5"]!;
		expect(ws.B8?.v).toBe("Nama Siswa");
		expect(ws.E9?.f).toBe("SUM(C9:D9)");
		expect(ws.F9?.f).toBe("AVERAGE(C9:D9)");
		expect(ws.G9?.f).toBe("RANK(F9,$F$9:$F$10)");
		expect([ws.G9?.v, ws.G10?.v]).toEqual([2, 1]);
		expect(ws.C11?.v).toBe(85);
		// Sesudah peringkat: S, I, A, lalu predikat ekskul.
		expect([ws.H8?.v, ws.J8?.v, ws.K8?.v]).toEqual(["S", "A", "Pramuka"]);
		expect([ws.H9?.v, ws.J9?.v, ws.K9?.v]).toEqual([1, 0, "B"]);
	});
});
