export interface DapodikPengguna {
	pengguna_id?: string
	nama?: string
	username?: string
	peran_id_str?: string
}

// updater_id = pengguna_id akun Dapodik yang tercatat mengubah data. Urutan sumbernya:
//   1. mata evaluasi yang sudah ada di Dapodik (akun yang dipakai operator selama ini);
//   2. semester baru tanpa mata evaluasi: satu-satunya akun "Operator Sekolah" dari getPengguna,
//      akun yang sama yang tercatat kalau operator membuat mata evaluasi lewat Dapodik.
// Tidak ada acuan atau akun operatornya lebih dari satu: berhenti, tidak menebak.
export function pilihUpdater(matev: { updater_id?: string }[], pengguna: DapodikPengguna[]): { id: string, akun?: string } {
	const dariMatev = matev.find(m => m.updater_id)?.updater_id;
	if (dariMatev)
		return { id: dariMatev };
	const operator = pengguna.filter(p => p.pengguna_id && /operator/i.test(p.peran_id_str ?? ""));
	const sekolah = operator.filter(p => /operator sekolah/i.test(p.peran_id_str ?? ""));
	const pilih = sekolah.length ? sekolah : operator;
	const unik = [...new Map(pilih.map(p => [p.pengguna_id!, p])).values()];
	if (unik.length === 1)
		return { id: unik[0]!.pengguna_id!, akun: unik[0]!.nama || unik[0]!.username };
	throw new Error(unik.length
		? `Dapodik belum punya mata evaluasi rapor semester ini, dan ada ${unik.length} akun operator (${unik.map(p => p.nama || p.username).join(", ")}), jadi akun pengubah tidak bisa dipilih otomatis. Buat satu mata evaluasi lewat Dapodik dulu, lalu coba lagi.`
		: "Dapodik belum punya mata evaluasi rapor semester ini dan akun Operator Sekolah tidak ditemukan, jadi akun pengubah (updater_id) tidak bisa ditentukan. Buat satu mata evaluasi lewat Dapodik dulu, lalu coba lagi.");
}
