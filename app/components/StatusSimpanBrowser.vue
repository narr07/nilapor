<script setup lang="ts">
	// Penanda di sidebar saat dibuka lewat browser: isian langsung tersimpan ke laptop admin.
	defineProps<{ collapsed?: boolean }>();

	const status = useSimpanBrowser();
	const { $simpanSekarang } = useNuxtApp();

	const tampil = computed(() => {
		switch (status.value.status) {
		case "menunggu":
		case "menyimpan":
			return { color: "info" as const, icon: "lucide:loader-circle", teks: "Menyimpan ke admin…", spin: true };
		case "tersimpan":
			return { color: "success" as const, icon: "lucide:cloud-check", teks: `Tersimpan di admin ${status.value.waktu}`, spin: false };
		case "gagal":
			return { color: "error" as const, icon: "lucide:cloud-off", teks: "Gagal menyimpan", spin: false };
		default:
			return { color: "neutral" as const, icon: "lucide:cloud", teks: "Tersambung ke admin", spin: false };
		}
	});
</script>

<template>
	<UTooltip :text="status.galat || tampil.teks">
		<UButton
			:color="tampil.color"
			variant="soft"
			size="sm"
			block
			:square="collapsed"
			:icon="tampil.icon"
			:loading="tampil.spin"
			:label="collapsed ? undefined : (status.status === 'gagal' ? 'Gagal menyimpan, coba lagi' : tampil.teks)"
			@click="status.status === 'gagal' && ($simpanSekarang as () => Promise<void>)()"
		/>
	</UTooltip>
</template>
