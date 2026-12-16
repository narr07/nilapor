import process from "node:process";

const host = process.env.TAURI_DEV_HOST;

export default defineNuxtConfig({
	modules: [
		"@vueuse/nuxt",
		"@nuxt/ui",
		"nuxt-svgo",
		"@nuxt/eslint"
	],
	app: {
		head: {
			title: "NILAPOR",
			charset: "utf-8",
			viewport: "width=device-width, initial-scale=1",
			meta: [
				{ name: "description", content: "Rapor SD Kurikulum Merdeka yang terhubung ke Web Service Dapodik" },
				{ name: "format-detection", content: "no" }
			],
			link: [
				{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }
			]
		}
	},
	css: [
		"@/assets/css/main.css"
	],
	svgo: {
		autoImportPath: "@/assets/"
	},
	ssr: false,
	vite: {
		clearScreen: false,
		envPrefix: ["VITE_", "TAURI_"],
		optimizeDeps: {
			include: ["@nuxt/ui > prosemirror-state", "sortablejs", "xlsx"]
		},
		server: {
			strictPort: true,
			hmr: host
				? {
					protocol: "ws",
					host,
					port: 3001
				}
				: undefined,
			watch: {
				ignored: ["**/src-tauri/**"]
			}
		}
	},
	devServer: {
		host: host || "localhost"
	},
	eslint: {
		config: {
			standalone: true
		}
	},
	devtools: {
		enabled: false
	},
	// Aplikasi harus jalan offline: semua ikon dibundel ke klien.
	icon: {
		provider: "none",
		fallbackToApi: false,
		clientBundle: {
			scan: true,
			sizeLimitKb: 512,
			// Ikon menu di app/utils/menu.ts tidak tertangkap pemindai (bukan di template).
			icons: [
				"lucide:arrow-left-right",
				// Ikon di dalam <script> (menu dropdown) juga tidak tertangkap pemindai.
				"lucide:chevron-down",
				"lucide:cloud",
				// Status simpan di browser (StatusSimpanBrowser.vue).
				"lucide:cloud-check",
				"lucide:cloud-off",
				"lucide:loader-circle",
				"lucide:building-2",
				"lucide:zap",
				"lucide:plug",
				"lucide:plug-zap",
				"lucide:external-link",
				"lucide:check-check",
				"lucide:cloud-download",
				"lucide:file-up",
				"lucide:folder",
				"lucide:folder-down",
				"lucide:folder-search",
				"lucide:folder-tree",
				"lucide:folder-up",
				"lucide:inbox",
				"lucide:key-round",
				"lucide:package",
				"lucide:package-plus",
				"lucide:shield-alert",
				"lucide:user-x",
				"lucide:globe",
				"lucide:eraser",
				"lucide:lightbulb",
				"lucide:sprout",
				"lucide:star",
				"lucide:thumbs-up",
				"lucide:camera",
				"lucide:graduation-cap",
				"lucide:hard-drive",
				"lucide:laptop",
				"lucide:smartphone",
				"lucide:library",
				"lucide:settings",
				"lucide:square-pen"
			]
		}
	},
	compatibilityDate: "2026-01-01"
});
