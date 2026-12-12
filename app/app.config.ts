// Versi diambil dari package.json supaya selalu sama dengan installer (lihat README, Rilis dan pembaruan).
import pkg from "../package.json";

export default defineAppConfig({
	app: {
		name: "NILAPOR",
		version: pkg.version,
		description: "Rapor SD Kurikulum Merdeka yang berjalan di laptop sekolah dan terhubung ke Web Service Dapodik.",
		author: "narr07",
		repo: "https://github.com/narr07/nilapor",
		website: "https://nilapor.permadi.dev"
	},
	ui: {
		colors: {
			primary: "emerald",
			neutral: "neutral"
		},
		// card: {
		//   defaultVariants: {
		//     variant: 'soft'
		//   }
		// },
		button: {
			slots: {
				base: "cursor-pointer"
			},
			defaultVariants: {
				variant: "subtle",
			}
		},
		badge: {
			defaultVariants: {
				variant: "soft"
			}
		},
		formField: {
			slots: {
				root: "w-full"
			}
		},
		input: {
			slots: {
				root: "w-full"
			},
			defaultVariants: {
				variant: "soft"
			}
		},
		textarea: {
			slots: {
				root: "w-full",
				base: "resize-none"
			},
			defaultVariants: {
				variant: "soft"
			}
		},
		select: {
			defaultVariants: {
				variant: "soft"
			}
		},
		selectMenu: {
			defaultVariants: {
				variant: "soft"
			}
		},
		inputMenu: {
			defaultVariants: {
				variant: "soft"
			}
		},
		inputNumber: {
			defaultVariants: {
				variant: "soft"
			}
		},
		inputTags: {
			defaultVariants: {
				variant: "soft"
			}
		},
		inputDate: {
			defaultVariants: {
				variant: "soft"
			}
		},
		inputTime: {
			defaultVariants: {
				variant: "soft"
			}
		},
		pinInput: {
			defaultVariants: {
				variant: "soft"
			}
		},
		accordion: {
			slots: {
				trigger: "cursor-pointer",
				item: "md:py-2"
			}
		},
		// Kolom yang dipin (nama di kiri, tombol aksi di kanan) harus berlatar penuh, bukan /75,
		// supaya teks kolom yang tergeser di bawahnya tidak tembus.
		table: {
			variants: {
				pinned: {
					true: {
						th: "sticky bg-default z-1",
						td: "sticky bg-default z-1"
					}
				}
			}
		},
		navigationMenu: {
			slots: {
				link: "cursor-pointer"
			}
		}
	}
});
