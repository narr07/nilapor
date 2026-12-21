<script setup lang="ts">
	// Catatan rilis diambil langsung dari CHANGELOG.md aplikasi, jadi situs dan aplikasi selalu sama isinya.
	import changelogMd from "../../../CHANGELOG.md?raw";

	const RILIS_GITHUB = "https://github.com/narr07/nilapor/releases";

	useSeoMeta({
		title: "Unduh NILAPOR dan Catatan Perubahan",
		description: "Unduh installer Windows NILAPOR, aplikasi nilai dan rapor SD yang terhubung ke Web Service Dapodik, serta catatan perubahan setiap versi.",
		ogTitle: "Unduh NILAPOR dan Catatan Perubahan",
		ogDescription: "Unduh installer Windows NILAPOR, aplikasi nilai dan rapor SD yang terhubung ke Web Service Dapodik, serta catatan perubahan setiap versi."
	});

	const rilis = uraiChangelog(changelogMd);
	const belum = (r?: { keterangan?: string }) => /belum/i.test(r?.keterangan ?? "");
	// Tombol unduh memakai versi terbaru yang sudah dirilis; versi teratas yang "belum dirilis" hanya diumumkan.
	const terbaru = rilis.find(r => !belum(r));
	const disiapkan = belum(rilis[0]) ? rilis[0] : undefined;
	const belumRilis = computed(() => !terbaru);
	// Versi untuk tombol unduh dibaca dari GitHub di browser, jadi langsung benar begitu rilis terbit
	// walau situs belum dibangun ulang. Sebelum terbaca: versi rilis terakhir di CHANGELOG.
	const versiGithub = useVersiTerbaru();
	const versi = computed(() => (versiGithub.value === useAppConfig().version ? terbaru?.versi : versiGithub.value));
	// Tautan langsung ke installer NSIS di rilis versi ini (nama berkas dari tauri-action).
	const unduhExe = computed(() => `${RILIS_GITHUB}/download/v${versi.value}/NILAPOR_${versi.value}_x64-setup.exe`);

	// APK Android untuk guru baru ikut dirilis mulai versi ini. Versi sebelumnya tidak punya berkas APK,
	// jadi tombolnya disembunyikan supaya tidak mengarah ke 404.
	const APK_SEJAK = [0, 3, 0];
	const angka = (v?: string) => (v ?? "0").split(".").map(x => Number.parseInt(x, 10) || 0);
	const minimal = (v: number[], m: number[]) => {
		for (let i = 0; i < m.length; i++) {
			if ((v[i] ?? 0) !== m[i])
				return (v[i] ?? 0) > m[i]!;
		}
		return true;
	};
	const adaApk = computed(() => !!versi.value && minimal(angka(versi.value), APK_SEJAK));
	const unduhApk = computed(() => `${RILIS_GITHUB}/download/v${versi.value}/NILAPOR-Guru_${versi.value}_android.apk`);
</script>

<template>
	<UContainer class="space-y-12 py-10">
		<UCard class="border-primary/30 bg-elevated/40">
			<div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
				<div class="max-w-2xl space-y-2">
					<UBadge :color="belumRilis ? 'warning' : 'success'" variant="subtle" size="sm">
						{{ belumRilis ? `Versi ${disiapkan?.versi ?? "pertama"} sedang disiapkan` : `Rilis terbaru: v${versi}` }}
					</UBadge>
					<h1 class="text-2xl font-bold text-highlighted sm:text-3xl">
						Unduh NILAPOR
					</h1>
					<p class="text-sm text-muted sm:text-base">
						Pasang NILAPOR untuk Windows di laptop admin sekolah, sebaiknya laptop yang sama dengan Dapodik. Guru bisa memakai
						laptop sendiri atau HP Android, lalu menarik data kelasnya dari admin.
					</p>
					<p v-if="belumRilis" class="text-sm text-muted">
						Installer belum diterbitkan. Setelah rilis pertama, berkasnya tersedia di halaman ini dan di GitHub Releases.
					</p>
					<p v-else-if="disiapkan" class="text-sm text-muted">
						Versi {{ disiapkan.versi }} sedang disiapkan. NILAPOR yang sudah terpasang akan menawarkannya sendiri setelah dirilis.
					</p>
				</div>
				<div class="flex shrink-0 flex-wrap items-center gap-3">
					<template v-if="!belumRilis">
						<UButton
							:label="`Unduh NILAPOR v${versi} (.exe)`"
							icon="i-lucide-download"
							size="lg"
							:to="unduhExe"
						/>
						<UButton
							v-if="adaApk"
							label="Unduh untuk Android (.apk)"
							icon="i-lucide-smartphone"
							size="lg"
							variant="soft"
							:to="unduhApk"
						/>
						<UButton
							label="Semua berkas di GitHub"
							icon="i-simple-icons-github"
							size="lg"
							color="neutral"
							variant="ghost"
							:to="`${RILIS_GITHUB}/tag/v${versi}`"
							target="_blank"
						/>
					</template>
					<UButton
						label="Panduan Instalasi"
						icon="i-lucide-book-open"
						size="lg"
						color="neutral"
						variant="outline"
						to="/memulai/instalasi"
					/>
					<UButton
						:label="adaApk ? 'Panduan HP Guru' : 'Versi Android segera hadir'"
						icon="i-lucide-smartphone"
						size="lg"
						color="neutral"
						variant="ghost"
						to="/panduan-guru/isi-dari-hp"
					/>
				</div>
			</div>
		</UCard>

		<section class="space-y-6">
			<div>
				<h2 class="text-xl font-bold text-highlighted">
					Catatan perubahan
				</h2>
				<p class="text-sm text-muted">
					Isinya sama dengan menu Tentang → Changelog di aplikasi.
				</p>
			</div>
			<UChangelogVersions>
				<UChangelogVersion
					v-for="(r, i) in rilis"
					:key="r.versi"
					:title="`Versi ${r.versi}`"
					:description="r.keterangan"
					:badge="{ label: `v${r.versi}`, color: i === 0 ? 'success' : 'primary', variant: 'subtle' }"
				>
					<template #body>
						<div class="space-y-5">
							<section v-for="(b, j) in r.bagian" :key="j">
								<h3 v-if="b.judul" class="mb-2 text-sm font-semibold text-highlighted">
									{{ b.judul }}
								</h3>
								<ul class="space-y-2.5 text-sm">
									<li
										v-for="(p, k) in b.butir"
										:key="k"
										class="flex items-start gap-2.5"
									>
										<UIcon name="i-lucide-circle-check" class="mt-0.5 size-4 shrink-0 text-primary" />
										<span class="leading-relaxed text-toned">{{ p }}</span>
									</li>
								</ul>
							</section>
						</div>
					</template>
				</UChangelogVersion>
			</UChangelogVersions>
		</section>
	</UContainer>
</template>
