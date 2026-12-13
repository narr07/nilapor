import { expect, test } from "bun:test";
import * as XLSX from "xlsx";
Object.assign(globalThis, await import("../app/utils/kurikulum.ts"));
const { buildTpWorkbook, readTpWorkbook } = await import("../app/utils/tpExcel.ts");
const mapel = [
	{ kode: "300110000", nama: "Bahasa Indonesia", singkat: "B. Indonesia" },
	{ kode: "401000000", nama: "Matematika", singkat: "Matematika" }
];

test("file asli e-Rapor (f_tp_Bahasa Indonesia.xlsx)", () => {
	const ws = XLSX.utils.aoa_to_sheet([
		["FORMAT IMPORT TP  BAHASA INDONESIA , JENJANG SD"], [],
		["NO", "TINGKAT", "FASE", "SEMESTER", "TUJUAN PEMBELAJARAN (Maximal 100 Karakter)"],
		[1, 1, "A", 1, "Mengenal huruf vokal dan konsonan melalui lagu atau permainan."],
		[2, 2, "A", 1, "Membaca kalimat sederhana dengan lafal dan intonasi yang tepat."],
		[3, 9, "A", 1, "tingkat salah"],
		[4, 3, "B", 1, ""]
	]);
	const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Worksheet");
	const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
	const r = readTpWorkbook(buf, mapel, "401000000");
	console.log(r);
	expect(r.rows.length).toBe(2);
	expect(r.rows[0].kode_mapel).toBe("300110000"); // dari judul, bukan fallback
	expect(r.issues.length).toBe(1);
});

test("template sendiri bolak-balik", () => {
	const bytes = buildTpWorkbook([
		{ kode: "401000000", nama: "Matematika", singkat: "Matematika", rows: [{ tingkat: 4, semester: 1, deskripsi: "menjumlahkan pecahan" }, { tingkat: 4, semester: 1, deskripsi: "" }] },
		{ kode: "300110000", nama: "Bahasa Indonesia", singkat: "B. Indonesia", rows: [{ tingkat: 5, semester: 2, deskripsi: "menulis puisi" }] }
	]);
	const r = readTpWorkbook(bytes.buffer, mapel);
	expect(r.rows).toEqual([
		{ no: 1, kode_mapel: "401000000", tingkat: 4, semester: 1, deskripsi: "menjumlahkan pecahan" },
		{ no: 1, kode_mapel: "300110000", tingkat: 5, semester: 2, deskripsi: "menulis puisi" }
	]);
	const wb = XLSX.read(bytes, { type: "array" });
	console.log(wb.SheetNames, XLSX.utils.sheet_to_json(wb.Sheets.Matematika!, { header: 1 }).slice(0, 4));
});

function buku(...sheets: [string, unknown[][]][]) {
	const wb = XLSX.utils.book_new();
	for (const [nama, aoa] of sheets)
		XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), nama);
	return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
const HEAD = ["NO", "TINGKAT", "FASE", "SEMESTER", "TUJUAN PEMBELAJARAN (Maximal 100 Karakter)"];
const denganSeni = (nama: string, kode = "700121000") => [...mapel, { kode, nama, singkat: nama }];

test("sheet Seni Budaya masuk ke satu-satunya mapel seni sekolah, apa pun namanya", () => {
	const file = buku(["Seni", [["FORMAT IMPORT TP SENI BUDAYA, JENJANG SD"], [], HEAD, [1, 1, "A", 1, "Mengenali unsur musik"]]]);
	expect(readTpWorkbook(file, denganSeni("Seni Rupa")).rows[0]?.kode_mapel).toBe("700121000");
	expect(readTpWorkbook(file, denganSeni("Seni Budaya", "843020100")).rows[0]?.kode_mapel).toBe("843020100");
	// Dua mapel seni aktif: tidak ditebak.
	const dua = [...denganSeni("Seni Rupa"), { kode: "700109000", nama: "Seni Musik", singkat: "Seni Musik" }];
	expect(readTpWorkbook(file, dua).issues[0]?.alasan).toContain("tidak dikenal");
});

test("kode mapel di baris 2 lebih dulu dari judul (nama mapel sudah diganti)", () => {
	const file = buku(["Worksheet", [["FORMAT IMPORT TP  SENI RUPA , JENJANG SD"], ["", "", 700121000], HEAD, [1, 2, "A", 1, "Menggambar"]]]);
	const r = readTpWorkbook(file, denganSeni("Seni dan Prakarya"), "401000000");
	expect(r.rows[0]?.kode_mapel).toBe("700121000");
});

test("file banyak sheet: sheet tak dikenal tidak masuk ke mapel di layar", () => {
	const file = buku(
		["Matematika", [["FORMAT IMPORT TP MATEMATIKA, JENJANG SD"], [], HEAD, [1, 1, "A", 1, "Membilang benda"]]],
		["Lain", [["FORMAT IMPORT TP BAHASA JAWA, JENJANG SD"], [], HEAD, [1, 1, "A", 1, "Nembang"]]]
	);
	const r = readTpWorkbook(file, mapel, "300110000");
	expect(r.rows.map(x => x.kode_mapel)).toEqual(["401000000"]);
	expect(r.issues[0]?.alasan).toContain("BAHASA JAWA");
});

test("template menulis kode mapel di baris 2 kolom C", () => {
	const bytes = buildTpWorkbook([{ kode: "401000000", nama: "Matematika", singkat: "Matematika", rows: [] }]);
	const wb = XLSX.read(bytes, { type: "array" });
	expect(wb.Sheets.Matematika!.C2?.v).toBe("401000000");
});

test("template TP: kolom TP divalidasi maks. 100 karakter di Excel", () => {
	const bytes = buildTpWorkbook([
		{ kode: "401000000", nama: "Matematika", singkat: "Matematika", rows: [{ tingkat: 1, semester: 1, deskripsi: "membilang" }] },
		{ kode: "300110000", nama: "Bahasa Indonesia", singkat: "B. Indonesia", rows: [] }
	]);
	const CFB = (XLSX as any).CFB;
	const zip = CFB.read(bytes, { type: "array" });
	const sheets = zip.FullPaths.map((p: string, i: number) => [p, zip.FileIndex[i]]).filter(([p]: [string]) => /worksheets\/sheet\d+\.xml$/.test(p));
	expect(sheets.length).toBe(2);
	for (const [, e] of sheets) {
		const xml = new TextDecoder().decode(new Uint8Array(e.content));
		expect(xml).toContain("type=\"textLength\"");
		expect(xml).toContain("<formula1>100</formula1>");
		expect(xml.indexOf("<dataValidations")).toBeGreaterThan(xml.indexOf("</sheetData>"));
	}
	// Tetap bisa dibaca kembali oleh import.
	expect(readTpWorkbook(bytes.buffer as ArrayBuffer, mapel).rows.length).toBe(1);
});
