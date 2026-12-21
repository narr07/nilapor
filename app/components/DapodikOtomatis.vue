<script lang="ts" setup>
	import { isTauri } from "~/utils/jembatan";

	// Saat NILAPOR admin dibuka, identitas sekolah, guru, dan siswa diperbarui diam-diam dari Dapodik
	// (alamat, telepon, sekolah asal, pekerjaan orang tua, dan lainnya), supaya Pelengkap Rapor ikut
	// lengkap setelah operator memperbaiki Dapodik. Hanya memperbarui, tidak menghapus apa pun; kalau
	// Dapodik tidak terjangkau, dilewati tanpa pesan. Sekali per aplikasi dibuka.
	const { user, session } = useAuth();
	const { perbaruiIdentitas } = useDapodikSync();
	const toast = useToast();

	let tunggu: ReturnType<typeof setTimeout> | undefined;
	onMounted(() => {
		const sem = session.value?.semesterId;
		if (!isTauri() || user.value?.level !== "admin" || !sem || sessionStorage.getItem("dapodik-otomatis"))
			return;
		sessionStorage.setItem("dapodik-otomatis", "1");
		// Beri waktu aplikasi selesai memuat data dulu.
		tunggu = setTimeout(async () => {
			const berubah = await perbaruiIdentitas(sem).catch(() => null);
			if (berubah)
				toast.add({ title: "Data siswa diperbarui dari Dapodik", description: `${berubah} siswa punya data baru (mis. alamat, telepon, sekolah asal).`, color: "success", icon: "lucide:refresh-cw" });
		}, 8000);
	});
	onBeforeUnmount(() => clearTimeout(tunggu));
</script>

<template>
	<span class="hidden" />
</template>
