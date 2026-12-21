// Semua halaman butuh login, kecuali halaman login dan sinkron akun guru.
const PUBLIC = new Set(["/login", "/sinkron"]);

const ADMIN_ONLY = [
	"/sesi-online",
	"/sinkron-drive",
	"/dapodik",
	"/pengguna",
	"/referensi",
	"/backup",
	"/kirim-nilai",
	"/pengaturan",
	"/status-penilaian",
	"/perkembangan-nilai",
	"/kokurikuler",
	"/cetak",
	"/transkrip",
	"/taraf-serap",
	"/kartu-akun"
];

const di = (path: string, awal: string) => path === awal || path.startsWith(`${awal}/`);

export default defineNuxtRouteMiddleware(async (to) => {
	// Lewat browser tidak ada tarik/kirim manual: data dimuat saat masuk dan tersimpan otomatis.
	if (diBrowser() && to.path === "/sinkron")
		return navigateTo("/");
	if (PUBLIC.has(to.path))
		return;

	const { session, loadWali, waliRombel } = useAuth();
	if (!session.value)
		return navigateTo("/login");

	if (session.value.user.level === "guru" && !waliRombel.value.length)
		await loadWali();

	if (session.value.user.level !== "admin" && ADMIN_ONLY.some(p => di(to.path, p)))
		return navigateTo("/");
});
