<script lang="ts" setup>
	import { isTauri } from "@tauri-apps/api/core";

	// Cek pembaruan diam-diam saat aplikasi dibuka, hanya bila ada internet. Tidak mengunduh apa
	// pun sebelum pengguna menekan "Update sekarang". Akun siswa tidak ditawari pembaruan.
	const { update, open, installing, progress, error, cek, pasang, nanti } = useUpdater();
	const { user } = useAuth();

	const catatan = computed(() => uraiCatatanRilis(update.value?.body ?? ""));
	const tanggalRilis = computed(() => {
		const date = update.value?.date;
		if (!date)
			return "";
		// Cukup tanggalnya (YYYY-MM-DD); format jam dari updater bisa berbeda antarversi.
		const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);
		return Number.isNaN(parsed.getTime()) ? "" : parsed.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
	});

	let tunggu: ReturnType<typeof setTimeout> | undefined;
	const bolehCek = () => isTauri() && user.value?.level !== "siswa";
	const cekSaatOnline = () => {
		window.removeEventListener("online", cekSaatOnline);
		if (bolehCek())
			void cek(true);
	};

	onMounted(() => {
		if (!bolehCek())
			return;
		if (navigator.onLine) {
			// Beri waktu aplikasi selesai memuat data dulu.
			tunggu = setTimeout(() => void cek(true), 5000);
		}
		else {
			window.addEventListener("online", cekSaatOnline);
		}
	});

	onBeforeUnmount(() => {
		clearTimeout(tunggu);
		window.removeEventListener("online", cekSaatOnline);
	});
</script>

<template>
	<UModal
		v-model:open="open"
		:dismissible="!installing"
		:close="!installing"
		:title="update ? `NILAPOR ${update.version} tersedia` : 'Pembaruan NILAPOR'"
		:description="update ? `Versi terpasang ${update.currentVersion}${tanggalRilis ? ` · dirilis ${tanggalRilis}` : ''}` : ''">
		<template #body>
			<div class="space-y-3">
				<!-- Elemen teks biasa: Nuxt UI tidak punya komponen untuk judul/daftar catatan rilis. -->
				<div v-if="catatan.length" class="max-h-72 space-y-2 overflow-auto rounded-md bg-elevated px-4 py-3 text-sm">
					<template v-for="(blok, i) in catatan" :key="i">
						<h4 v-if="blok.jenis === 'judul'" class="pt-1 font-semibold text-highlighted">
							{{ blok.teks[0] }}
						</h4>
						<ul v-else-if="blok.jenis === 'daftar'" class="list-disc space-y-1 pl-5">
							<li v-for="(item, j) in blok.teks" :key="j" class="leading-6">
								{{ item }}
							</li>
						</ul>
						<p v-else class="leading-6">
							{{ blok.teks[0] }}
						</p>
					</template>
				</div>
				<p v-else class="text-sm text-muted">
					Versi baru berisi perbaikan dan fitur terbaru.
				</p>

				<template v-if="installing">
					<UProgress :model-value="progress || null" />
					<p class="text-xs text-muted">
						{{ progress < 100 ? `Mengunduh pembaruan... ${progress}%` : "Memasang pembaruan. NILAPOR ditutup sebentar lalu dibuka kembali." }}
					</p>
				</template>

				<UAlert
					v-if="error"
					color="error"
					variant="subtle"
					icon="lucide:triangle-alert"
					title="Pembaruan gagal"
					:description="error" />

				<p class="text-xs text-muted">
					Nilai, rapor, dan backup tetap aman; pembaruan hanya mengganti program. Jangan memperbarui saat Sesi Online sedang dibuka untuk guru.
				</p>
			</div>
		</template>
		<template #footer>
			<div class="flex w-full justify-end gap-2">
				<UButton
					color="neutral"
					variant="outline"
					:disabled="installing"
					@click="nanti">
					Nanti
				</UButton>
				<UButton icon="lucide:download" :loading="installing" @click="pasang">
					Update sekarang
				</UButton>
			</div>
		</template>
	</UModal>
</template>
