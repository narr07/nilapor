import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { uraiChangelog } from "../app/utils/changelog.ts";

describe("uraiChangelog", () => {
	it("membaca versi, keterangan, bagian, dan butir", () => {
		const md = "# Changelog\n\n## 0.2.0 (2026-12-13)\n\n### Baru\n\n- **Tebal** dan `kode`\n- Kedua\n\n## 0.1.0\n\n- Tanpa bagian\n";
		const r = uraiChangelog(md);
		expect(r).toHaveLength(2);
		expect(r[0]).toEqual({ versi: "0.2.0", keterangan: "2026-12-13", bagian: [{ judul: "Baru", butir: ["Tebal dan kode", "Kedua"] }] });
		expect(r[1]!.bagian[0]).toEqual({ butir: ["Tanpa bagian"] });
	});

	it("CHANGELOG.md proyek terbaca dan versi terbarunya sama dengan package.json", () => {
		const md = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
		const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
		const r = uraiChangelog(md);
		expect(r.length).toBeGreaterThan(0);
		expect(r[0]!.versi).toBe(pkg.version);
		expect(r[0]!.bagian.flatMap(b => b.butir).length).toBeGreaterThan(0);
	});
});
