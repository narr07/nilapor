import { expect, test } from "bun:test";
import { uraiSorotan } from "../docs/app/utils/sorotan";

// Empat aplikasi memakai gaya catatan rilis yang berbeda; semuanya harus terbaca di kartu "Yang baru".
test("butir berjudul tebal, dengan versi dari judul rilis", () => {
	const md = "# Catatan\n\n## v1.14.0 (2026-12-15)\n\n- **Pindah siswa** (Hasil). Tombol `Berikutnya` ada.\n- **Simpan ke Arsip**: tombol baru.\n\n## v1.13.0\n\n- **Lama.** isi";
	expect(uraiSorotan(md, "", 2)).toEqual([
		{ versi: "1.14.0", judul: "Pindah siswa", teks: "Tombol Berikutnya ada." },
		{ versi: "1.14.0", judul: "Simpan ke Arsip", teks: "Tombol baru." }
	]);
	expect(uraiSorotan(md).at(-1)!.versi).toBe("1.13.0");
});

test("butir polos memakai judul bagian, satu per bagian", () => {
	const md = "### Simpan PDF\n\n- Tombol baru.\n- Butir kedua.\n\n---\n\n## Unduh NILAPOR v0.5.6\n\n- **Windows**: unduh";
	expect(uraiSorotan(md, "0.5.6")).toEqual([{ versi: "0.5.6", judul: "Simpan PDF", teks: "Tombol baru." }]);
});
