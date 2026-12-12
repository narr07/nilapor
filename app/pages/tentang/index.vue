<script lang="ts" setup>
	import { invoke } from "@tauri-apps/api/core";

	const appConfig = useAppConfig();
	const toast = useToast();

	async function buka(url: string) {
		try {
			await invoke("buka_tautan", { url });
		}
		catch (e) {
			toast.add({ title: "Tautan tidak bisa dibuka", description: pesanError(e), color: "error" });
		}
	}

	// Cek pembaruan kapan saja. Bila ada versi baru, jendela pembaruan (UpdateNotifier) terbuka.
	const { checking, error: updateError, cek } = useUpdater();
	const pesanUpdate = ref("");
	async function periksaPembaruan() {
		pesanUpdate.value = "";
		const ada = await cek();
		if (!ada && !updateError.value)
			pesanUpdate.value = `${appConfig.app.name} sudah versi terbaru.`;
	}

	const info = [
		{ icon: "lucide:hard-drive", judul: "Data tersimpan di laptop ini", isi: "Nilai dan rapor disimpan di laptop sekolah, bukan di server internet." },
		{ icon: "lucide:refresh-cw", judul: "Data induk dari Dapodik", isi: "Sekolah, guru, siswa, rombel, dan pembelajaran ditarik lewat Web Service Dapodik dan hanya bisa diperbaiki di Dapodik." },
		{ icon: "lucide:globe", judul: "Guru mengisi dari rumah", isi: "Admin membuka Sesi Online sementara, guru tarik data dan kirim nilai lewat link dan PIN." }
	];
</script>

<template>
	<div class="space-y-6">
		<UCard variant="subtle">
			<div class="flex items-center gap-4">
				<SvgoLogo filled :font-controlled="false" class="size-16 shrink-0" />
				<div class="min-w-0">
					<div class="flex flex-wrap items-center gap-2">
						<h2 class="text-xl font-bold">
							{{ appConfig.app.name }}
						</h2>
						<UBadge color="primary" variant="subtle" size="sm">
							v{{ appConfig.app.version }}
						</UBadge>
					</div>
					<p class="mt-0.5 text-sm text-muted">
						Nilai dan rapor SD Kurikulum Merdeka
					</p>
				</div>
			</div>
			<p class="mt-4 text-sm leading-relaxed text-toned">
				{{ appConfig.app.description }}
			</p>
			<div class="mt-4 flex flex-wrap gap-2">
				<UButton icon="lucide:globe" @click="buka(appConfig.app.website)">
					Buka situs NILAPOR
				</UButton>
				<UButton
					icon="lucide:history"
					color="neutral"
					variant="soft"
					to="/tentang/changelog">
					Lihat perubahan
				</UButton>
				<UButton
					icon="lucide:refresh-cw"
					color="neutral"
					variant="soft"
					:loading="checking"
					@click="periksaPembaruan">
					Cek pembaruan
				</UButton>
			</div>
			<UAlert
				v-if="pesanUpdate"
				class="mt-3"
				color="success"
				variant="subtle"
				icon="lucide:circle-check"
				:title="pesanUpdate" />
			<UAlert
				v-else-if="updateError"
				class="mt-3"
				color="error"
				variant="subtle"
				icon="lucide:triangle-alert"
				title="Gagal memeriksa pembaruan"
				:description="updateError" />
		</UCard>

		<div class="grid gap-4 sm:grid-cols-3">
			<UCard v-for="i in info" :key="i.judul">
				<UIcon :name="i.icon" class="size-5 text-primary" />
				<p class="mt-2 text-sm font-semibold">
					{{ i.judul }}
				</p>
				<p class="mt-1 text-xs leading-relaxed text-muted">
					{{ i.isi }}
				</p>
			</UCard>
		</div>

		<UCard>
			<template #header>
				<span class="font-semibold">Pembuat</span>
			</template>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="text-sm">
					<p class="font-medium">
						narr07 (Dinar Permadi)
					</p>
					<p class="text-muted">
						Lisensi MIT, kode terbuka di GitHub. Sekeluarga dengan NILUJI, aplikasi ujian CBT offline.
					</p>
				</div>
				<div class="flex flex-wrap gap-2">
					<UButton
						icon="lucide:globe"
						color="neutral"
						variant="soft"
						size="sm"
						@click="buka('https://permadi.dev')">
						permadi.dev
					</UButton>
					<UButton
						icon="lucide:code"
						color="neutral"
						variant="soft"
						size="sm"
						@click="buka(appConfig.app.repo)">
						Kode sumber
					</UButton>
				</div>
			</div>
		</UCard>
	</div>
</template>
