import * as XLSX from "xlsx";

// SheetJS versi gratis tidak bisa menulis Data Validation Excel, jadi aturannya disisipkan
// langsung ke XML sheet di dalam file .xlsx (zip) memakai pembaca zip bawaan SheetJS (CFB).
// Urutan elemen mengikuti skema OOXML: <dataValidations> sesudah <mergeCells> / <sheetData>,
// sebelum <ignoredErrors>. Sudah dicek dengan Microsoft Excel (validasi terbaca, tanpa perbaikan).

interface CfbEntry { content: Uint8Array | number[] }
interface CfbContainer { FullPaths: string[], FileIndex: CfbEntry[] }
interface Cfb {
	read: (data: Uint8Array, opts: { type: "array" }) => CfbContainer
	write: (c: CfbContainer, opts: { fileType: "zip", type: "array" }) => ArrayBuffer | number[]
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface ValidasiPanjang {
	kolom: string // mis. "E"
	mulaiBaris: number // baris pertama data (1-based)
	maks: number
	judul: string
	pesan: string
}

// Tambahkan aturan "panjang teks <= maks" ke kolom yang sama di setiap sheet.
export function tambahValidasiPanjang(xlsx: Uint8Array, v: ValidasiPanjang): Uint8Array {
	const CFB = (XLSX as unknown as { CFB: Cfb }).CFB;
	const zip = CFB.read(xlsx, { type: "array" });
	const aturan = "<dataValidations count=\"1\"><dataValidation type=\"textLength\" operator=\"lessThanOrEqual\" allowBlank=\"1\""
		+ ` showInputMessage="1" showErrorMessage="1" promptTitle="${esc(v.judul)}" prompt="${esc(v.pesan)}"`
		+ ` errorTitle="${esc(v.judul)}" error="${esc(v.pesan)}" sqref="${v.kolom}${v.mulaiBaris}:${v.kolom}5000">`
		+ `<formula1>${v.maks}</formula1></dataValidation></dataValidations>`;
	zip.FullPaths.forEach((path, i) => {
		if (!/\/xl\/worksheets\/sheet\d+\.xml$/.test(path))
			return;
		const entry = zip.FileIndex[i]!;
		const xml = new TextDecoder().decode(new Uint8Array(entry.content));
		if (xml.includes("<dataValidations"))
			return;
		const posisi = xml.includes("</mergeCells>") ? "</mergeCells>" : "</sheetData>";
		entry.content = new TextEncoder().encode(xml.replace(posisi, `${posisi}${aturan}`));
	});
	return new Uint8Array(CFB.write(zip, { fileType: "zip", type: "array" }));
}
