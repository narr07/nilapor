// Membuat gambar pratinjau tautan (Open Graph, 1200x630) untuk situs dokumentasi:
//   docs/public/og-image.png
// Jalankan dari folder docs: bun scripts/og-image.ts

import { join } from "node:path";
import sharp from "sharp";

const OUT = join(import.meta.dirname, "..", "public", "og-image.png");

// Simbol N NILAPOR dari brand/nilapor-simbol-putih.svg (kapsul terisi).
const symbol = `
	<path d="M40.51 70L40.51 186A14 14 0 0 0 68.51 186L68.51 70A14 14 0 0 0 40.51 70ZM42.39 77L109.36 193A14 14 0 0 0 133.61 179L66.64 63A14 14 0 0 0 42.39 77ZM187.49 70L187.49 186A14 14 0 0 0 215.49 186L215.49 70A14 14 0 0 0 187.49 70Z"/>
	<path fill="#A7F3D0" d="M147.49 150L147.49 186A14 14 0 0 0 175.49 186L175.49 150A14 14 0 0 0 147.49 150Z"/>`;

const font = "Segoe UI, Arial, Helvetica, sans-serif";
const points = ["Data dari Web Service Dapodik", "Guru isi nilai dari rumah", "Cetak rapor per kelas"];

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
	<defs>
		<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="#020617"/>
			<stop offset="1" stop-color="#0f172a"/>
		</linearGradient>
		<radialGradient id="glow" cx="0.85" cy="0.1" r="0.7">
			<stop offset="0" stop-color="#10b981" stop-opacity="0.35"/>
			<stop offset="1" stop-color="#10b981" stop-opacity="0"/>
		</radialGradient>
	</defs>
	<rect width="1200" height="630" fill="url(#bg)"/>
	<rect width="1200" height="630" fill="url(#glow)"/>
	<rect x="0" y="0" width="12" height="630" fill="#10b981"/>

	<g transform="translate(80 84)">
		<rect width="132" height="132" rx="30" fill="#059669"/>
		<g transform="translate(13 13) scale(0.415)" fill="#ffffff">${symbol}</g>
	</g>
	<text x="240" y="178" font-family="${font}" font-size="88" font-weight="800" fill="#ffffff" letter-spacing="2">NILAPOR</text>

	<text x="80" y="318" font-family="${font}" font-size="58" font-weight="700" fill="#ffffff">Nilai dan Rapor SD</text>
	<text x="80" y="388" font-family="${font}" font-size="58" font-weight="700" fill="#34d399">Kurikulum Merdeka</text>

	${points.map((p, i) => `
	<g transform="translate(80 ${452 + i * 46})">
		<circle cx="10" cy="-10" r="7" fill="#10b981"/>
		<text x="32" y="0" font-family="${font}" font-size="30" fill="#cbd5e1">${p}</text>
	</g>`).join("")}

	<text x="1120" y="580" text-anchor="end" font-family="${font}" font-size="28" font-weight="600" fill="#94a3b8">nilapor.permadi.dev</text>
	<text x="1120" y="540" text-anchor="end" font-family="${font}" font-size="26" fill="#64748b">Gratis &amp; open source</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(OUT);
console.log(`Gambar Open Graph dibuat: ${OUT}`);
