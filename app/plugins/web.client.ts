// Di browser (link Sesi Online), setiap perubahan data guru langsung disimpan ke laptop admin
// sekitar 1,5 detik setelah guru berhenti mengetik/mengklik. Di aplikasi, plugin ini tidak aktif.
export default defineNuxtPlugin(() => {
	if (!diBrowser())
		return;

	const status = useSimpanBrowser();
	const { session } = useAuth();
	const sync = useGuruSync();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let jalan = false;
	let ulang = false;

	async function simpan() {
		const s = session.value;
		if (!s?.user.ptk_id || !s.semesterId)
			return;
		if (jalan) {
			ulang = true;
			return;
		}
		jalan = true;
		status.value = { ...status.value, status: "menyimpan" };
		try {
			await sync.simpanLangsung(s.user.ptk_id, s.semesterId);
			status.value = { status: "tersimpan", waktu: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }), galat: "" };
		}
		catch (e) {
			status.value = { ...status.value, status: "gagal", galat: pesanError(e) };
		}
		finally {
			jalan = false;
			if (ulang) {
				ulang = false;
				jadwalkan();
			}
		}
	}

	function jadwalkan() {
		status.value = { ...status.value, status: "menunggu" };
		clearTimeout(timer);
		timer = setTimeout(simpan, 1500);
	}

	aturSaatBerubah(jadwalkan);
	aturSaatPutus((galat) => {
		status.value = { ...status.value, status: "gagal", galat };
	});

	// Jangan biarkan guru menutup tab sebelum isian terakhir sampai di admin.
	window.addEventListener("beforeunload", (e) => {
		if (status.value.status === "menunggu" || status.value.status === "menyimpan")
			e.preventDefault();
	});

	return { provide: { simpanSekarang: simpan } };
});
