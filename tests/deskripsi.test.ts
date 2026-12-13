import { expect, test } from "bun:test";
const { deskripsiCapaian, hurufKecilAwal } = await import("../app/utils/kurikulum.ts");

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
