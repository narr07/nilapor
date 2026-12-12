// Repo GitHub NILAPOR belum dibuat, jadi tautan GitHub (repo, issues, sunting halaman) belum dipasang.
// Tautan ke permadi.dev sengaja dipasang di header, footer, dan daftar isi sebagai tautan balik.
const PERMADI = "https://permadi.dev";

export default defineAppConfig({
	ui: {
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
	version: "0.1.0",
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
			}
		]
	},
	toc: {
		title: "Daftar Isi Halaman",
		bottom: {
			title: "Tautan Cepat",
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
				}
			]
		}
	}
});
