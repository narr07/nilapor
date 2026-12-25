import pkg from "../../package.json";

// Tautan ke permadi.dev sengaja dipasang di header, footer, dan daftar isi sebagai tautan balik.
const PERMADI = "https://permadi.dev";
const REPO = "https://github.com/narr07/nilapor";

export default defineAppConfig({
	ui: {
		pageHero: { slots: { container: "py-16 sm:py-20 lg:py-24" } },
		pageSection: { slots: { container: "py-12 sm:py-16 lg:py-20" } },
		colors: {
			primary: "emerald",
			neutral: "slate"
		},
		footer: {
			slots: {
				root: "border-t border-default",
				left: "text-sm text-muted"
			}
		},
		prose: {
			codeIcon: {
				md: "i-lucide-file-text",
				markdown: "i-lucide-file-text",
				csv: "i-lucide-file-spreadsheet",
				json: "i-lucide-file-code",
				bash: "i-lucide-terminal",
				sh: "i-lucide-terminal",
				powershell: "i-lucide-terminal"
			}
		}
	},
	seo: {
		siteName: "Panduan NILAPOR"
	},
	repository: "narr07/nilapor",
	// Versi saat situs dibangun; di browser diganti versi rilis terbaru (useVersiTerbaru).
	version: pkg.version,
	header: {
		title: "NILAPOR",
		to: "/",
		logo: {
			alt: "NILAPOR",
			light: "",
			dark: ""
		},
		search: true,
		colorMode: true,
		links: [
			{
				label: "Panduan",
				icon: "i-lucide-book-open",
				to: "/memulai/instalasi",
				color: "neutral" as const,
				variant: "ghost" as const
			},
			{
				label: "Rilis & Unduhan",
				icon: "i-lucide-download",
				to: "/rilis",
				color: "neutral" as const,
				variant: "ghost" as const
			},
			{
				label: "permadi.dev",
				icon: "i-lucide-globe",
				to: PERMADI,
				target: "_blank",
				color: "neutral" as const,
				variant: "ghost" as const
			},
			{
				"icon": "i-simple-icons-github",
				"to": REPO,
				"target": "_blank",
				"aria-label": "Repositori GitHub NILAPOR",
				"color": "neutral" as const,
				"variant": "ghost" as const
			}
		]
	},
	footer: {
		credits: `NILAPOR Nilai & Rapor SD • Lisensi MIT © ${new Date().getFullYear()}`,
		colorMode: false,
		links: [
			{
				label: "permadi.dev",
				icon: "i-lucide-globe",
				to: PERMADI,
				target: "_blank"
			},
			{
				label: "NILUJI (ujian CBT)",
				icon: "i-lucide-book-open-check",
				to: "https://niluji.permadi.dev",
				target: "_blank"
			},
			{
				label: "Proyek lain Dinar Permadi",
				icon: "i-lucide-layout-grid",
				to: `${PERMADI}/id/projek`,
				target: "_blank"
			},
			{
				label: "Laporkan Masalah",
				icon: "i-lucide-bug",
				to: `${REPO}/issues`,
				target: "_blank"
			},
			{
				"icon": "i-simple-icons-github",
				"to": REPO,
				"target": "_blank",
				"aria-label": "NILAPOR di GitHub"
			}
		]
	},
	toc: {
		title: "Daftar Isi Halaman",
		bottom: {
			title: "Tautan Cepat",
			edit: `${REPO}/edit/main/docs/content`,
			links: [
				{
					icon: "i-lucide-download",
					label: "Unduh Installer",
					to: "/rilis"
				},
				{
					icon: "i-lucide-history",
					label: "Catatan Perubahan",
					to: "/rilis"
				},
				{
					icon: "i-lucide-user",
					label: "Dinar Permadi (permadi.dev)",
					to: PERMADI,
					target: "_blank"
				},
				{
					icon: "i-lucide-star",
					label: "Beri Bintang di GitHub",
					to: REPO,
					target: "_blank"
				}
			]
		}
	}
});
