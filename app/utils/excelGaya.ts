import type { CellObject, CellStyle, WorkSheet } from "xlsx-js-style";
import type { Penanda } from "~/composables/useRapor";
import * as XLSX from "xlsx-js-style";

// Pembantu Excel bergaya (garis, tebal, rata tengah) untuk laporan yang dicetak: leger dan taraf serap.
// Pustaka `xlsx` biasa tidak bisa menulis gaya sel; `xlsx-js-style` adalah turunannya dengan API sama.

export { XLSX };

export type Sel = string | number | null | { f: string, v?: number | string, z?: string };

const garis = { style: "thin" as const, color: { rgb: "000000" } };
export const BINGKAI: CellStyle["border"] = { top: garis, bottom: garis, left: garis, right: garis };
const HURUF = { name: "Arial", sz: 10 };

export const G = {
	judul: { font: { ...HURUF, sz: 13, bold: true }, alignment: { horizontal: "center" } },
	tebal: { font: { ...HURUF, bold: true } },
	kepala: { font: { ...HURUF, bold: true }, alignment: { horizontal: "center", vertical: "center", wrapText: true }, fill: { fgColor: { rgb: "D9EAD3" } }, border: BINGKAI },
	isi: { font: HURUF, border: BINGKAI, alignment: { vertical: "center" } },
	angka: { font: HURUF, border: BINGKAI, alignment: { horizontal: "center", vertical: "center" } },
	kaki: { font: { ...HURUF, bold: true }, border: BINGKAI, alignment: { horizontal: "center", vertical: "center" }, fill: { fgColor: { rgb: "F2F2F2" } } },
	tengah: { font: HURUF, alignment: { horizontal: "center", wrapText: true } }
} satisfies Record<string, CellStyle>;

// Lembar dari array baris. Sel { f } jadi rumus (nilai v ikut ditulis supaya langsung tampil).
export function lembar(baris: Sel[][]): WorkSheet {
	const ws: WorkSheet = {};
	let maxC = 0;
	baris.forEach((row, r) => row.forEach((v, c) => {
		if (v === null || v === "")
			return;
		maxC = Math.max(maxC, c);
		const cell: CellObject = typeof v === "object"
			? { t: typeof v.v === "string" ? "s" : "n", f: v.f, v: v.v ?? 0, z: v.z }
			: { t: typeof v === "number" ? "n" : "s", v };
		ws[XLSX.utils.encode_cell({ r, c })] = cell;
	}));
	ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(baris.length - 1, 0), c: maxC } });
	ws["!font"] = HURUF;
	return ws;
}

// Gaya untuk kotak r0..r1 × c0..c1 (sel kosong ikut dibuat supaya garisnya utuh).
export function gaya(ws: WorkSheet, r0: number, c0: number, r1: number, c1: number, s: CellStyle, z?: string) {
	for (let r = r0; r <= r1; r++) {
		for (let c = c0; c <= c1; c++) {
			const a = XLSX.utils.encode_cell({ r, c });
			const cell = (ws[a] ??= { t: "s", v: "" }) as CellObject;
			cell.s = s;
			if (z)
				cell.z = z;
		}
	}
	const ref = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
	ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(ref.e.r, r1), c: Math.max(ref.e.c, c1) } });
}

export const gabung = (ws: WorkSheet, r0: number, c0: number, r1: number, c1: number) =>
	(ws["!merges"] ??= []).push({ s: { r: r0, c: c0 }, e: { r: r1, c: c1 } });

export const kolom = (n: number) => XLSX.utils.encode_col(n);

// Peringkat kompetisi (nilai sama = peringkat sama, berikutnya dilompati), sama dengan RANK di Excel.
export function peringkat(xs: (number | null)[]): (number | null)[] {
	return xs.map(x => (x === null ? null : xs.filter(y => y !== null && y > x).length + 1));
}

// Tanda tangan dua kolom (kiri, kanan): judul di atas, nama tebal bergaris bawah, NIP di bawahnya.
export function tandaTangan(baris: Sel[][], r: number, kiri: [number, string[], Penanda | null], kanan: [number, string[], Penanda | null]) {
	for (const [c, judul, p] of [kiri, kanan]) {
		judul.forEach((t, i) => (baris[r + i] ??= [])[c] = t);
		(baris[r + 5] ??= [])[c] = p?.nama ?? "........................................";
		(baris[r + 6] ??= [])[c] = p?.nip ? `NIP. ${p.nip}` : "NIP.";
	}
	return (ws: WorkSheet) => {
		for (const [c] of [kiri, kanan]) {
			gaya(ws, r, c, r + 4, c, G.tengah);
			gaya(ws, r + 5, c, r + 5, c, { ...G.tengah, font: { ...G.tebal.font, underline: true } });
			gaya(ws, r + 6, c, r + 6, c, G.tengah);
		}
	};
}

export const bulat2 = (x: number) => Math.round(x * 100) / 100;

export function tulis(wb: XLSX.WorkBook): Uint8Array {
	return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
}
