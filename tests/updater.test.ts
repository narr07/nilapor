import { expect, test } from "bun:test";
const { pilihUpdater } = await import("../app/utils/updaterDapodik.ts");

const op = (id: string, nama: string, peran = "Operator Sekolah") => ({ pengguna_id: id, nama, peran_id_str: peran });

test("pakai updater dari mata evaluasi yang sudah ada", () => {
	expect(pilihUpdater([{ updater_id: "" }, { updater_id: "u-matev" }], [op("u-op", "Operator")])).toEqual({ id: "u-matev" });
});

test("semester baru: satu akun Operator Sekolah", () => {
	const r = pilihUpdater([], [op("u-op", "Budi"), op("u-kepsek", "Kepala", "Kepala Sekolah"), op("u-ptk", "Guru", "PTK")]);
	expect(r).toEqual({ id: "u-op", akun: "Budi" });
});

test("tidak menebak: dua operator atau tanpa operator", () => {
	expect(() => pilihUpdater([], [op("a", "A"), op("b", "B")])).toThrow("2 akun operator");
	expect(() => pilihUpdater([], [op("k", "Kepala", "Kepala Sekolah")])).toThrow("tidak ditemukan");
});
