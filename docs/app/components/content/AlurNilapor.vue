<script setup lang="ts">
	import type { TimelineItem } from "@nuxt/ui";
	import { useIntervalFn, useMediaQuery } from "@vueuse/core";

	// Diagram alur data di hero beranda: Dapodik ⇄ NILAPOR, lalu empat langkah kerja rapor.
	// Langkah yang menyala berpindah pelan supaya alurnya terbaca; berhenti kalau pengguna
	// memilih gerak minimal, atau saat salah satu langkah disorot dengan mouse.

	interface Langkah extends TimelineItem {
		value: number;
		tag: string[];
	}

	const langkah: Langkah[] = [
		{
			value: 0,
			date: "Langkah 1",
			title: "Tarik data induk",
			description: "Sekali klik dari Web Service Dapodik, tanpa mengetik ulang.",
			icon: "i-lucide-refresh-cw",
			tag: ["Sekolah", "Guru", "Rombel", "Siswa"]
		},
		{
			value: 1,
			date: "Langkah 2",
			title: "Guru mengisi nilai",
			description: "Di laptop sekolah, atau dari rumah lewat Sesi Online.",
			icon: "i-lucide-square-pen",
			tag: ["TP", "Nilai & capaian", "Ekskul", "Link + PIN"]
		},
		{
			value: 2,
			date: "Langkah 3",
			title: "Cek kelengkapan",
			description: "Status per kelas dan mapel. Rapor kosong tidak bisa dicetak.",
			icon: "i-lucide-list-checks",
			tag: ["Status penilaian", "Kehadiran", "Catatan wali"]
		},
		{
			value: 3,
			date: "Langkah 4",
			title: "Cetak & kirim",
			description: "Rapor satu kelas sekaligus, lalu nilai kembali ke Dapodik.",
			icon: "i-lucide-printer",
			tag: ["Leger", "Rapor", "Transkrip", "Kirim ke Dapodik"]
		}
	];

	const aktif = ref(langkah.length - 1);
	const ditahan = ref(false);
	const gerakMinimal = useMediaQuery("(prefers-reduced-motion: reduce)");

	useIntervalFn(() => {
		if (!ditahan.value && !gerakMinimal.value)
			aktif.value = (aktif.value + 1) % langkah.length;
	}, 2600);
</script>

<template>
	<div
		class="relative w-full overflow-hidden rounded-2xl border border-default bg-default/70 shadow-2xl shadow-primary/10 backdrop-blur"
		@mouseenter="ditahan = true"
		@mouseleave="ditahan = false"
	>
		<div class="flex items-center justify-between gap-3 border-b border-default px-5 py-3">
			<div class="flex items-center gap-1.5">
				<span class="size-2.5 rounded-full bg-error/70" />
				<span class="size-2.5 rounded-full bg-warning/70" />
				<span class="size-2.5 rounded-full bg-success/70" />
			</div>
			<span class="hidden text-xs font-medium text-muted sm:inline">Alur data di laptop admin</span>
			<UBadge
				icon="i-lucide-wifi-off"
				color="neutral"
				variant="subtle"
				size="sm"
			>
				Tanpa server internet
			</UBadge>
		</div>

		<div class="space-y-6 p-5 sm:p-6">
			<!-- Dapodik ⇄ NILAPOR -->
			<div class="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-3">
				<div class="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-default bg-elevated/60 p-3">
					<div class="grid size-10 shrink-0 place-items-center rounded-lg bg-info/15 text-info">
						<UIcon name="i-lucide-database" class="size-5" />
					</div>
					<div class="min-w-0">
						<p class="truncate text-sm font-semibold text-highlighted">
							Dapodik
						</p>
						<p class="truncate text-xs text-muted">
							Data induk sekolah
						</p>
					</div>
				</div>

				<div class="flex shrink-0 items-center justify-center gap-3 sm:flex-col sm:gap-1">
					<div class="alur-garis h-5 w-0.5 rounded-full sm:h-0.5 sm:w-16" />
					<span class="text-[10px] font-medium tracking-wide text-muted uppercase">Web Service</span>
					<div class="alur-garis alur-garis--balik h-5 w-0.5 rounded-full sm:h-0.5 sm:w-16" />
				</div>

				<div class="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 p-3">
					<img src="/favicon.svg" alt="" class="size-10 shrink-0 rounded-lg">
					<div class="min-w-0">
						<p class="truncate text-sm font-semibold text-highlighted">
							NILAPOR
						</p>
						<p class="truncate text-xs text-muted">
							Nilai & rapor
						</p>
					</div>
				</div>
			</div>

			<!-- Empat langkah -->
			<UTimeline
				v-model="aktif"
				:items="langkah"
				size="sm"
				:ui="{ date: 'text-[11px] uppercase tracking-wide', title: 'text-sm', description: 'text-xs' }"
			>
				<template #description="{ item }">
					<p class="text-xs text-muted">
						{{ item.description }}
					</p>
					<div class="mt-2 flex flex-wrap gap-1.5">
						<UBadge
							v-for="t in (item as Langkah).tag"
							:key="t"
							:color="(item as Langkah).value <= aktif ? 'primary' : 'neutral'"
							variant="subtle"
							size="sm"
						>
							{{ t }}
						</UBadge>
					</div>
				</template>
			</UTimeline>
		</div>
	</div>
</template>

<style scoped>
	/* Garis putus-putus yang mengalir: data masuk dari Dapodik, nilai kembali ke Dapodik. */
	/* Di HP kotak Dapodik dan NILAPOR bertumpuk, jadi garisnya tegak. */
	.alur-garis {
		background-image: linear-gradient(180deg, var(--ui-primary) 50%, transparent 50%);
		background-size: 2px 10px;
		animation: alur-turun 0.9s linear infinite;
	}
	@media (min-width: 640px) {
		.alur-garis {
			background-image: linear-gradient(90deg, var(--ui-primary) 50%, transparent 50%);
			background-size: 10px 2px;
			animation-name: alur-jalan;
		}
	}
	.alur-garis--balik {
		animation-direction: reverse;
		opacity: 0.6;
	}
	@keyframes alur-jalan {
		to {
			background-position: 10px 0;
		}
	}
	@keyframes alur-turun {
		to {
			background-position: 0 10px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.alur-garis {
			animation: none;
		}
	}
</style>
