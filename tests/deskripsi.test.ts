import { expect, test } from "bun:test";
const { deskripsiCapaian, hurufKecilAwal, susunDeskripsi } = await import("../app/utils/kurikulum.ts");

test("satu kalimat EYD: kapital di awal, serta, titik di akhir", () => {
	expect(deskripsiCapaian(["menjumlahkan pecahan"], ["mengukur luas"]))
		.toBe("Menunjukkan penguasaan yang baik dalam menjumlahkan pecahan, serta perlu bantuan dalam mengukur luas.");
	expect(deskripsiCapaian(["a", "b", "c"], ["d", "e"]))
		.toBe("Menunjukkan penguasaan yang baik dalam a, b, dan c, serta perlu bantuan dalam d dan e.");
	expect(deskripsiCapaian(["a"], [])).toBe("Menunjukkan penguasaan yang baik dalam a.");
	expect(deskripsiCapaian([], ["d"])).toBe("Perlu bantuan dalam d.");
	expect(deskripsiCapaian([], [])).toBe("");
});

test("TP dari import yang belum rapi tetap jadi kalimat bersih", () => {
	expect(deskripsiCapaian(["Membaca  kata sederhana.", " Menulis huruf, "], ["Menyebutkan nama bulan Januari sampai Juni.."]))
		.toBe("Menunjukkan penguasaan yang baik dalam membaca kata sederhana dan menulis huruf, serta perlu bantuan dalam menyebutkan nama bulan Januari sampai Juni.");
});

test("nama diri di awal TP tidak dikecilkan", () => {
	expect(hurufKecilAwal("Mengenal simbol Pancasila")).toBe("mengenal simbol Pancasila");
	expect(hurufKecilAwal("Pancasila sebagai dasar negara")).toBe("Pancasila sebagai dasar negara");
	expect(hurufKecilAwal("Al-Qur'an sebagai pedoman hidup")).toBe("Al-Qur'an sebagai pedoman hidup");
	expect(hurufKecilAwal("Januari sampai Juni")).toBe("Januari sampai Juni");
	expect(hurufKecilAwal("NKRI sebagai negara kepulauan")).toBe("NKRI sebagai negara kepulauan");
});

test("batas panjang: TP dilewati utuh, kalimat tidak terpotong", () => {
	const tp = (n: number) => `menjelaskan materi nomor ${n} ${"x".repeat(60)}`; // ±87 karakter
	const r = susunDeskripsi([tp(1), tp(2), tp(3)], [tp(4), tp(5)], 300);
	expect(r.teks.length).toBeLessThanOrEqual(300);
	expect(r.teks).toContain(tp(1));
	expect(r.teks).toContain(tp(4));
	expect(r.teks.endsWith(".")).toBe(true);
	expect(r.terlewat).toBe(3 - 1 + 2 - 1 - (r.teks.includes(tp(2)) ? 1 : 0));
	// Batas diturunkan: tetap minimal 1 ✓ + 1 !, ditandai kepanjangan kalau tidak muat.
	const kecil = susunDeskripsi([tp(1)], [tp(4)], 150);
	expect(kecil.kepanjangan).toBe(true);
	expect(kecil.terlewat).toBe(0);
});
