# NILAPOR — Riset Branding

Tanggal: 12 Desember 2026

## Nama

**NILAPOR**, gabungan *Nilai* + *Lapor*. Rapor pada dasarnya adalah laporan hasil belajar, jadi namanya langsung menjelaskan isi aplikasinya.

Satu keluarga dengan NILUJI:

| Aplikasi | Kepanjangan | Tugas |
| --- | --- | --- |
| NILUJI | Nilai Ujian | Ujian berbasis komputer (CBT) offline |
| NILAPOR | Nilai Lapor | Rapor SD Kurikulum Merdeka, terhubung ke Web Service Dapodik |

Penulisan:
- Nama produk: **NILAPOR**, huruf kapital semua seperti NILUJI
- Nama repo, folder, dan paket: `nilapor`
- Cara baca: ni-la-por

## Nama yang dihindari

| Nama | Alasan |
| --- | --- |
| e-Rapor / eRapor | Nama aplikasi resmi Kemendikdasmen (e-Rapor SD/SMP/SMA). Memakainya bisa membuat orang mengira ini aplikasi pemerintah. |
| Rapor Pendidikan | Produk resmi Kemendikbud lain: laporan evaluasi layanan pendidikan, pengganti Rapor Mutu. |
| Rapor Merdeka | Sudah dipakai aplikasi rapor lain dan pernah diteliti di SDN 005 Sambaliung. |

Dalam teks, sebut aplikasi resmi itu apa adanya, misalnya "terhubung ke Dapodik lewat Web Service, seperti e-Rapor resmi". Jangan pakai logo, warna, atau tata letak yang meniru e-Rapor atau Dapodik.

## Hasil pengecekan nama

- Pencarian web: tidak ada aplikasi bernama Nilapor. Nama terdekat adalah SP4N-LAPOR, platform pengaduan publik. Bidangnya berbeda, jadi risiko tertukar kecil.
- Google Play: tidak ditemukan.
- GitHub: `narr07/nilapor` masih kosong.
- **Belum dicek:** pangkalan data merek DJKI (pdki-indonesia.dgip.go.id). Cek di sana sebelum nama dipakai di rilis publik.

Alternatif yang juga dipertimbangkan:
- **WALASKU**: kesannya hanya untuk wali kelas.
- **CAPAI**: kata umum, sulit dicari dan sulit didaftarkan sebagai merek.

## Posisi (draf)

> Rapor SD jadi rapi tanpa menunggu server: isi nilai di laptop guru, cetak rapor, lalu kirim ke Dapodik.

Pembeda yang bisa dijual (dari kode lama di branch `feature/integrasi-erapor` repo NILUJI):
- Tarik sekolah, GTK, rombel, dan siswa langsung dari Web Service Dapodik
- Kirim nilai rapor ke Dapodik
- Sesi online di jaringan lokal, jadi guru mapel bisa mengisi nilai dari HP atau laptop masing-masing
- Cetak rapor, transkrip, dan leger tanpa internet

## Langkah berikutnya

1. Cek nama di PDKI DJKI.
2. Logo dan warna: dibuat sekeluarga dengan NILUJI tetapi tetap bisa dibedakan.
3. Siapkan proyek Nuxtor di folder ini, lalu pindahkan kode dari branch `feature/integrasi-erapor`. Ganti semua sebutan "e-Rapor" dan kunci `nuxt-erapor:*` menjadi `nilapor`.
