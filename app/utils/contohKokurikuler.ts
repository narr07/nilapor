// Bank contoh kegiatan kokurikuler SD (fase A–C) untuk mengisi cepat form Tambah Kegiatan.
// Semua contoh tetap bisa diubah setelah dipilih; kegiatan juga tetap bisa diisi manual.
// Tujuan akhir ditulis diawali huruf kecil dan tanpa titik, sama dengan aturan form.

export interface ContohKoku {
	nama: string
	tema: string
	tujuan: string
	kelas: number[]
	dimensi: string[] // kode DIMENSI di kokurikuler.ts
}

const A = [1, 2];
const B = [3, 4];
const C = [5, 6];
const AB = [1, 2, 3, 4];
const BC = [3, 4, 5, 6];
const SEMUA = [1, 2, 3, 4, 5, 6];

export const TEMA_CONTOH = {
	kebiasaan: "7 Kebiasaan Anak Indonesia Hebat",
	berkelanjutan: "Gaya Hidup Berkelanjutan",
	lokal: "Kearifan Lokal",
	bhinneka: "Bhinneka Tunggal Ika",
	sehat: "Bangunlah Jiwa dan Raganya",
	demokrasi: "Suara Demokrasi",
	teknologi: "Rekayasa dan Teknologi",
	wirausaha: "Kewirausahaan",
	literasi: "Gemar Membaca dan Berkarya",
	iman: "Akhlak Mulia dan Ibadah"
} as const;

const T = TEMA_CONTOH;
const c = (nama: string, tema: string, tujuan: string, kelas: number[], dimensi: string): ContohKoku =>
	({ nama, tema, tujuan, kelas, dimensi: dimensi.split(" ") });

export const CONTOH_KOKURIKULER: ContohKoku[] = [
	// ===== Fase A (kelas 1–2) =====
	c("Bangun Pagi, Aku Siap Sekolah", T.kebiasaan, "membiasakan bangun pagi dan menyiapkan perlengkapan sekolah sendiri", A, "kemandirian kesehatan"),
	c("Jurnal Kebiasaan Baikku", T.kebiasaan, "mencatat kebiasaan baik harian bersama orang tua dengan gambar dan tanda centang", A, "kemandirian komunikasi keimanan"),
	c("Aku Senang Berdoa", T.iman, "membiasakan berdoa sebelum dan sesudah kegiatan dengan tertib", A, "keimanan kemandirian"),
	c("Berbagi Bekal dengan Teman", T.iman, "berbagi makanan dan mainan dengan teman sebagai wujud kasih sayang", A, "keimanan kolaborasi"),
	c("Isi Piringku", T.sehat, "mengenal dan memilih makanan bergizi seimbang untuk bekal sekolah", A, "kesehatan kemandirian penalaran"),
	c("Cuci Tangan Pakai Sabun", T.sehat, "mempraktikkan cuci tangan pakai sabun dengan langkah yang benar", A, "kesehatan kemandirian"),
	c("Senam Ceria Pagi Hari", T.sehat, "mengikuti senam bersama dengan gembira dan teratur", A, "kesehatan kolaborasi"),
	c("Gigi Sehat, Senyum Ceria", T.sehat, "membiasakan menggosok gigi dengan benar dan mengurangi makanan manis", A, "kesehatan kemandirian"),
	c("Kelasku Bersih dan Rapi", T.berkelanjutan, "menjaga kebersihan kelas secara bergiliran sesuai jadwal piket", A, "kolaborasi kemandirian kewargaan"),
	c("Buang Sampah pada Tempatnya", T.berkelanjutan, "memilah sampah organik dan anorganik di lingkungan sekolah", A, "kewargaan penalaran"),
	c("Menanam di Gelas Bekas", T.berkelanjutan, "menanam dan merawat tanaman kecil di gelas bekas", A, "kemandirian kreativitas penalaran"),
	c("Hemat Air dan Listrik", T.berkelanjutan, "membiasakan mematikan keran dan lampu yang tidak dipakai", A, "kewargaan kemandirian"),
	c("Mainan dari Barang Bekas", T.teknologi, "membuat mainan sederhana dari kardus dan botol bekas", A, "kreativitas penalaran"),
	c("Permainan Tradisional Daerahku", T.lokal, "memainkan permainan tradisional daerah bersama teman secara sportif", A, "kolaborasi kesehatan kewargaan"),
	c("Lagu Daerah Kesukaanku", T.lokal, "menyanyikan dan memperagakan lagu daerah setempat", A, "kreativitas komunikasi kewargaan"),
	c("Makanan Khas Daerahku", T.lokal, "mengenal makanan khas daerah dan bahan pembuatnya", A, "penalaran komunikasi kewargaan"),
	c("Aku dan Keluargaku", T.bhinneka, "menceritakan anggota keluarga dan kebiasaan baik di rumah", A, "komunikasi keimanan"),
	c("Teman-Temanku Berbeda", T.bhinneka, "mengenal perbedaan ciri dan kesukaan teman serta saling menghargai", A, "kewargaan kolaborasi"),
	c("Aturan Kelas Kita", T.demokrasi, "menyusun dan menaati kesepakatan kelas bersama", A, "kewargaan kolaborasi komunikasi"),
	c("Memilih Ketua Kelas", T.demokrasi, "mengikuti pemilihan ketua kelas secara jujur dan menerima hasilnya", A, "kewargaan komunikasi"),
	c("Pojok Baca Kelasku", T.literasi, "membiasakan membaca buku cerita bergambar setiap hari", A, "kemandirian komunikasi"),
	c("Mendongeng di Depan Kelas", T.literasi, "menceritakan kembali isi buku cerita dengan bahasa sendiri", A, "komunikasi kreativitas"),
	c("Pasar Mainan Kelas", T.wirausaha, "bermain jual beli sederhana untuk mengenal nilai uang", A, "penalaran komunikasi kolaborasi"),
	c("Kolase Alam Sekitar", T.berkelanjutan, "membuat kolase dari daun dan bahan alam di sekitar sekolah", A, "kreativitas penalaran"),

	// ===== Fase B (kelas 3–4) =====
	c("Tidur Cepat, Bangun Segar", T.kebiasaan, "mengatur jadwal tidur dan bangun sendiri serta mencatatnya setiap hari", B, "kemandirian kesehatan"),
	c("Gemar Belajar di Rumah", T.kebiasaan, "menyusun jadwal belajar di rumah dan melaksanakannya dengan tertib", B, "kemandirian penalaran"),
	c("Tujuh Kebiasaan Hebat Sepekan", T.kebiasaan, "menjalankan tujuh kebiasaan anak Indonesia hebat dan merefleksikannya setiap pekan", BC, "kemandirian kesehatan keimanan"),
	c("Sahabat Ibadah", T.iman, "membiasakan ibadah harian dan saling mengingatkan dengan teman", B, "keimanan kolaborasi"),
	c("Peduli Teman yang Sakit", T.iman, "menunjukkan kepedulian kepada teman atau tetangga yang sedang kesulitan", B, "keimanan kewargaan komunikasi"),
	c("Kantin Sehat Sekolahku", T.sehat, "mengamati jajanan sekolah dan memilih jajanan yang sehat", B, "kesehatan penalaran komunikasi"),
	c("Olahraga Tradisional", T.sehat, "memainkan olahraga tradisional dengan aturan yang disepakati", B, "kesehatan kolaborasi kewargaan"),
	c("Bekal Sehat Buatanku", T.sehat, "merencanakan dan menyiapkan bekal sehat bersama keluarga", B, "kesehatan kemandirian kreativitas"),
	c("Bank Sampah Kelas", T.berkelanjutan, "mengumpulkan dan mencatat sampah anorganik yang bisa didaur ulang", B, "kolaborasi kewargaan penalaran"),
	c("Kebun Sayur Mini", T.berkelanjutan, "menanam dan merawat sayuran di pot atau lahan sekolah secara berkelompok", B, "kolaborasi kemandirian penalaran"),
	c("Kompos dari Sisa Makanan", T.berkelanjutan, "membuat kompos sederhana dari sisa makanan dan daun kering", B, "penalaran kolaborasi"),
	c("Ecobrick Kelasku", T.berkelanjutan, "mengolah sampah plastik menjadi ecobrick untuk bangku sederhana", B, "kreativitas kolaborasi kewargaan"),
	c("Kaulinan Barudak", T.lokal, "memainkan dan mengenalkan permainan tradisional Sunda kepada teman", B, "kolaborasi kewargaan komunikasi"),
	c("Mengenal Pupuh dan Kawih", T.lokal, "menyanyikan pupuh atau kawih Sunda dan memahami pesan di dalamnya", BC, "kreativitas komunikasi kewargaan"),
	c("Cerita Rakyat Daerahku", T.lokal, "menceritakan kembali cerita rakyat daerah dan pesan moralnya", B, "komunikasi penalaran keimanan"),
	c("Kerajinan dari Bambu", T.lokal, "membuat kerajinan sederhana dari bambu atau bahan lokal", B, "kreativitas kemandirian"),
	c("Pakaian Adat Nusantara", T.bhinneka, "mengenal pakaian adat dari berbagai daerah dan menampilkannya", B, "kewargaan komunikasi"),
	c("Hari Raya Teman-Temanku", T.bhinneka, "mengenal hari besar agama yang berbeda dan cara saling menghormati", B, "keimanan kewargaan komunikasi"),
	c("Musyawarah Kelas", T.demokrasi, "bermusyawarah untuk memutuskan kegiatan kelas dan menghargai pendapat teman", B, "kewargaan komunikasi kolaborasi"),
	c("Kotak Saran Kelas", T.demokrasi, "menyampaikan usulan secara tertulis dan menanggapinya dengan santun", B, "komunikasi kewargaan penalaran"),
	c("Jembatan dari Stik Es Krim", T.teknologi, "merancang jembatan sederhana dari stik es krim dan menguji kekuatannya", B, "penalaran kreativitas kolaborasi"),
	c("Mainan Bertenaga Angin", T.teknologi, "membuat kincir atau mobil balon yang bergerak karena angin", B, "kreativitas penalaran"),
	c("Prakiraan Cuaca Kelas", T.teknologi, "mengamati dan mencatat cuaca harian lalu menyajikannya dalam tabel", B, "penalaran kolaborasi komunikasi"),
	c("Pentas Puisi dan Cerita", T.literasi, "membaca puisi atau cerita di depan teman dengan ekspresi yang tepat", B, "komunikasi kreativitas"),
	c("Majalah Dinding Kelas", T.literasi, "membuat majalah dinding berisi tulisan dan gambar karya siswa", B, "kreativitas kolaborasi komunikasi"),
	c("Pojok Literasi Keliling", T.literasi, "meminjamkan dan merekomendasikan buku bacaan kepada teman", B, "komunikasi kolaborasi kemandirian"),
	c("Jualan Hasil Kebun Kelas", T.wirausaha, "menjual hasil kebun kelas dan mencatat uang masuk dengan jujur", B, "kewargaan penalaran kolaborasi"),
	c("Celengan Impianku", T.wirausaha, "menabung secara teratur dan mencatat tabungan untuk tujuan tertentu", AB, "kemandirian penalaran"),

	// ===== Fase C (kelas 5–6) =====
	c("Rapor Kebiasaan Hebatku", T.kebiasaan, "memantau tujuh kebiasaan anak Indonesia hebat dengan grafik sederhana", C, "kemandirian penalaran kesehatan"),
	c("Ibadah Tepat Waktu", T.iman, "melaksanakan ibadah tepat waktu dan mencatatnya dalam jurnal harian", C, "keimanan kemandirian"),
	c("Aksi Berbagi untuk Sesama", T.iman, "merencanakan dan melaksanakan kegiatan berbagi kepada warga sekitar yang membutuhkan", C, "keimanan kolaborasi kewargaan"),
	c("Gerakan Anti Perundungan", T.iman, "mengampanyekan sikap saling menghormati dan menolak perundungan di sekolah", C, "kewargaan komunikasi keimanan"),
	c("Duta Gizi Sekolah", T.sehat, "mengampanyekan makan bergizi seimbang melalui poster dan presentasi", C, "kesehatan komunikasi kreativitas"),
	c("Kesehatan Remaja dan Pubertas", T.sehat, "memahami perubahan tubuh masa pubertas dan cara merawat diri", C, "kesehatan penalaran"),
	c("Kenali Bahaya Rokok dan Narkoba", T.sehat, "menjelaskan bahaya rokok dan narkoba serta cara menolaknya", C, "kesehatan penalaran komunikasi"),
	c("Kelola Emosi, Hati Tenang", T.sehat, "mengenali emosi diri dan mempraktikkan cara menenangkan diri", C, "kesehatan kemandirian"),
	c("Sekolah Bebas Sampah Plastik", T.berkelanjutan, "merancang aksi mengurangi sampah plastik di sekolah dan mengukur hasilnya", C, "kewargaan penalaran kolaborasi"),
	c("Daur Ulang Kertas", T.berkelanjutan, "mengolah kertas bekas menjadi kertas baru dan produk kerajinan", C, "kreativitas penalaran kolaborasi"),
	c("Biopori di Halaman Sekolah", T.berkelanjutan, "membuat lubang resapan biopori untuk mencegah genangan air", C, "penalaran kolaborasi kewargaan"),
	c("Hemat Energi Sekolahku", T.berkelanjutan, "menghitung pemakaian listrik sekolah dan mengusulkan cara menghematnya", C, "penalaran komunikasi kewargaan"),
	c("Tanaman Obat Keluarga", T.berkelanjutan, "menanam tanaman obat keluarga dan menjelaskan manfaatnya", BC, "kesehatan penalaran kolaborasi"),
	c("Siaga Bencana", T.berkelanjutan, "mengenali risiko bencana di sekitar sekolah dan berlatih evakuasi", C, "penalaran kolaborasi kesehatan"),
	c("Festival Budaya Sunda", T.lokal, "menampilkan seni, kuliner, dan permainan Sunda dalam pentas sekolah", C, "kreativitas kolaborasi kewargaan"),
	c("Kuliner Tradisional Daerahku", T.lokal, "meneliti dan membuat makanan tradisional daerah bersama keluarga", C, "penalaran kreativitas komunikasi"),
	c("Batik dan Motif Daerah", T.lokal, "membuat karya bermotif khas daerah dengan teknik sederhana", C, "kreativitas kewargaan"),
	c("Wawancara Tokoh Kampung", T.lokal, "mewawancarai tokoh masyarakat tentang sejarah kampung dan menuliskannya", C, "komunikasi penalaran kewargaan"),
	c("Peta Budaya Nusantara", T.bhinneka, "menyusun peta keragaman budaya Indonesia secara berkelompok", C, "kewargaan kolaborasi penalaran"),
	c("Sahabat Pena Antardaerah", T.bhinneka, "bertukar surat dengan siswa dari daerah lain tentang budaya masing-masing", C, "komunikasi kewargaan"),
	c("Pemilu Kelas", T.demokrasi, "menyelenggarakan pemilihan ketua kelas dengan kampanye, pemungutan suara, dan penghitungan yang jujur", C, "kewargaan komunikasi kolaborasi"),
	c("Debat Santun", T.demokrasi, "menyampaikan pendapat dengan alasan dan menanggapi pendapat berbeda secara santun", C, "komunikasi penalaran kewargaan"),
	c("Parlemen Cilik Sekolah", T.demokrasi, "mengusulkan aturan sekolah melalui musyawarah perwakilan kelas", C, "kewargaan komunikasi penalaran"),
	c("Robot Sederhana dari Barang Bekas", T.teknologi, "merancang robot atau mesin sederhana dari barang bekas dan menjelaskan cara kerjanya", C, "kreativitas penalaran kolaborasi"),
	c("Filter Air Sederhana", T.teknologi, "merancang alat penjernih air sederhana dan menguji hasilnya", C, "penalaran kolaborasi"),
	c("Berpikir Komputasional", T.teknologi, "memecahkan masalah sehari-hari dengan langkah algoritma sederhana", C, "penalaran kreativitas"),
	c("Bijak Bermedia Digital", T.teknologi, "menggunakan gawai dan internet secara aman, sehat, dan bertanggung jawab", C, "kewargaan penalaran kesehatan"),
	c("Membuat Video Edukasi", T.teknologi, "membuat video pendek berisi pesan edukasi secara berkelompok", C, "kreativitas komunikasi kolaborasi"),
	c("Bazar Kewirausahaan", T.wirausaha, "merencanakan, membuat, dan menjual produk serta menghitung keuntungan", C, "kreativitas penalaran kolaborasi"),
	c("Olahan Pangan Lokal", T.wirausaha, "mengolah bahan pangan lokal menjadi produk bernilai jual", C, "kreativitas kemandirian kewargaan"),
	c("Kerajinan Daur Ulang Bernilai Jual", T.wirausaha, "membuat kerajinan dari bahan daur ulang dan memasarkannya", C, "kreativitas kolaborasi komunikasi"),
	c("Koperasi Kelas", T.wirausaha, "mengelola koperasi kelas dengan pembukuan sederhana yang jujur", C, "kewargaan penalaran kolaborasi"),
	c("Buku Antologi Kelas", T.literasi, "menulis cerita atau puisi lalu menyusunnya menjadi buku kelas", C, "kreativitas komunikasi kolaborasi"),
	c("Podcast Cerita Sekolah", T.literasi, "merekam siaran pendek tentang kegiatan atau tokoh di sekolah", C, "komunikasi kreativitas kolaborasi"),
	c("Jurnalis Cilik", T.literasi, "meliput peristiwa di sekolah dan menuliskannya menjadi berita", C, "komunikasi penalaran"),
	c("Pameran Karya Akhir Tahun", T.literasi, "memamerkan dan menjelaskan karya terbaik kepada pengunjung", SEMUA, "komunikasi kreativitas kolaborasi")
];

export const KELAS_FASE: Record<"A" | "B" | "C", number[]> = { A, B, C };

// "Fase A · Kelas 1–2", "Kelas 3–6", "Semua kelas".
export function labelKelasContoh(kelas: number[]): string {
	const ks = [...kelas].sort((a, b) => a - b);
	if (ks.length === 6)
		return "Semua kelas";
	const rentang = ks.length > 1 ? `Kelas ${ks[0]}–${ks.at(-1)}` : `Kelas ${ks[0]}`;
	const fase = (Object.entries(KELAS_FASE) as [string, number[]][]).find(([, f]) => f.length === ks.length && f.every((x, i) => x === ks[i]))?.[0];
	return fase ? `Fase ${fase} · ${rentang}` : rentang;
}

// Contoh yang cocok untuk kelas terpilih (kosong = semua), contoh fase paling pas di atas.
export function contohUntukKelas(tingkat: number[]): ContohKoku[] {
	if (!tingkat.length)
		return CONTOH_KOKURIKULER;
	const cocok = (x: ContohKoku) => x.kelas.filter(k => tingkat.includes(k)).length;
	return CONTOH_KOKURIKULER
		.filter(x => cocok(x) > 0)
		.map((x, i) => ({ x, i, skor: cocok(x) / x.kelas.length }))
		.sort((a, b) => b.skor - a.skor || a.i - b.i)
		.map(r => r.x);
}
