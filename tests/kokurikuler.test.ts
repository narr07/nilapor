import { expect, test } from "bun:test";
const { CONTOH_KOKURIKULER, contohUntukKelas, labelKelasContoh } = await import("../app/utils/contohKokurikuler.ts");
const { DIMENSI } = await import("../app/utils/kokurikuler.ts");

const kode = new Set(DIMENSI.map(d => d.kode));

test("bank contoh: isian valid dan siap disimpan", () => {
	const nama = new Set<string>();
	for (const c of CONTOH_KOKURIKULER) {
		expect(nama.has(c.nama)).toBe(false);
		nama.add(c.nama);
		expect(c.tujuan.charAt(0)).toBe(c.tujuan.charAt(0).toLowerCase());
		expect(c.tujuan.endsWith(".")).toBe(false);
		expect(c.dimensi.length).toBeGreaterThanOrEqual(2);
		for (const d of c.dimensi)
			expect(kode.has(d)).toBe(true);
		for (const k of c.kelas)
			expect(k >= 1 && k <= 6).toBe(true);
	}
});

test("bank contoh: tiap kelas punya banyak pilihan dan semua dimensi terwakili", () => {
	for (let k = 1; k <= 6; k++)
		expect(contohUntukKelas([k]).length).toBeGreaterThanOrEqual(20);
	const dipakai = new Set(CONTOH_KOKURIKULER.flatMap(c => c.dimensi));
	expect(dipakai.size).toBe(DIMENSI.length);
});

test("contoh yang pas fasenya diurutkan lebih dulu", () => {
	const hasil = contohUntukKelas([5, 6]);
	expect(hasil[0]!.kelas).toEqual([5, 6]);
	expect(hasil.every(c => c.kelas.some(k => k >= 5))).toBe(true);
	expect(contohUntukKelas([]).length).toBe(CONTOH_KOKURIKULER.length);
});

test("label kelas contoh", () => {
	expect(labelKelasContoh([1, 2])).toBe("Fase A · Kelas 1–2");
	expect(labelKelasContoh([3, 4, 5, 6])).toBe("Kelas 3–6");
	expect(labelKelasContoh([1, 2, 3, 4, 5, 6])).toBe("Semua kelas");
});
