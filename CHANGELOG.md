# Changelog

## 0.5.6 (21 Desember 2026)

### Simpan PDF

- Tombol baru Simpan PDF di Cetak Rapor (Nilai Rapor, Pelengkap, Leger), Taraf Serap, dan Transkrip Ijazah. PDF langsung tersimpan di folder Downloads tanpa dialog cetak, isinya sama persis dengan hasil cetak (ukuran kertas, satu rapor per halaman, leger mendatar).
- Bisa satu siswa, satu kelas, atau semua kelas sekaligus. Nama file mengikuti isinya, misalnya "Rapor Kelas 5 2026-2027 Ganjil.pdf".
- Tersedia di aplikasi Windows. Di HP Android dan browser guru tetap lewat Cetak, lalu pilih Simpan sebagai PDF.

## 0.5.5 (21 Desember 2026)

### Pelengkap Rapor di tempat wali kelas

- Wali kelas yang mencetak Pelengkap Rapor dari browser (Sesi Online), aplikasi guru, atau Sinkron Drive kini mendapat data lengkap siswa kelasnya: nama dan pekerjaan orang tua, alamat, telepon, pendidikan sebelumnya, anak ke-, tanggal diterima, dan wali. Identitas sekolah (NSS, desa, kode pos, dan lainnya) juga ikut.
- Data itu hanya dikirim untuk siswa di kelas yang ia walikan. Guru mapel tetap hanya menerima nama, NISN/NIS, dan data dasar. NIK tidak pernah dikirim.
- Supaya data baru masuk, wali kelas cukup Tarik Ulang atau masuk lagi ke Sesi Online setelah admin memperbarui NILAPOR.

## 0.5.4 (21 Desember 2026)

### Data Dapodik diperbarui otomatis

- Setiap kali NILAPOR admin dibuka, identitas sekolah, guru, dan siswa diperbarui sendiri dari Dapodik: alamat, telepon, pendidikan sebelumnya, pekerjaan orang tua, dan lainnya. Jadi setelah operator melengkapi data di Dapodik, Pelengkap Rapor ikut lengkap tanpa perlu menekan Ambil Data Dapodik.
- Pembaruan ini hanya memperbarui, tidak menghapus apa pun. Kelas, anggota kelas, nilai, catatan, dan koreksi siswa tidak disentuh. Kalau Dapodik tidak bisa dihubungi atau mengirim data kosong, pembaruan dilewati.
- Kalau ada siswa yang datanya berubah, muncul pemberitahuan singkat berisi jumlahnya.

## 0.5.3 (21 Desember 2026)

### Pindah Data Kelas

- Wali kelas yang mengisi rapor di laptop sendiri bisa memindahkan data kelasnya ke laptop operator: Backup & Restore → Pindah Data Kelas → Ekspor, lalu Impor di laptop operator.
- Isinya nilai dan TP tiap mapel, kehadiran, catatan wali kelas, kenaikan, kokurikuler, dan nilai ekskul satu kelas. Kelas lain tidak tersentuh.
- Sebelum diimpor tampil pratinjau: berapa isian baru, berubah, atau sama. Tiap mapel bisa diarahkan ke mapel lain (misalnya kode atau nama mapel berbeda di kedua laptop) atau dilewati.
- Mapel yang diajar guru lain (misalnya PAI, PJOK) bawaannya tidak diimpor, supaya nilai dari guru itu tidak tertimpa.
- Data laptop operator dibackup otomatis sebelum impor.

## 0.5.2 (21 Desember 2026)

### Cetak Taraf Serap

- Halaman Taraf Serap punya tombol Cetak: satu kelas, semua kelas sekaligus rekapnya, atau rekap saja.
- Lembar per kelas berisi tabel target kurikulum, rata-rata nilai, daya serap, dan keterangan, lengkap dengan tanda tangan kepala sekolah dan guru kelas.
- Lembar rekap memuat tabel target dan rata-rata nilai semua kelas, dengan tempat tanda tangan pengawas dan kepala sekolah.
- Tempat dan tanggal tanda tangan mengikuti pengaturan Cetak Rapor.

### Cetak Leger

- Leger kini bisa dicetak langsung dan dipratinjau di halaman Cetak Rapor (jenis cetak Leger), tidak hanya diunduh sebagai Excel.
- Kertas mendatar, satu kelas per halaman, atau semua kelas sekaligus. Angkanya sama persis dengan Excel leger.
- Leger (cetak dan Excel) kini juga memuat ketidakhadiran Sakit, Izin, Alpa dan predikat tiap ekstrakurikuler.

### Perbaikan

- Isian dari browser (catatan wali kelas, kehadiran, kenaikan, kokurikuler, nilai ekskul) tetap sampai ke admin walaupun simpan nilai sedang ditolak. Sebelumnya, satu penolakan membuat semua isian berikutnya tidak terkirim.
- Perubahan predikat dan catatan ekskul oleh wali kelas di browser kini masuk ke admin, tidak hanya saat masih kosong. Isian pembina yang tidak diubah wali kelas tetap aman.

## 0.5.1 (21 Desember 2026)

### Perbaikan

- Wali kelas kini menerima nilai dan TP semua mapel di kelasnya, termasuk mapel yang diajar guru lain seperti PAI dan PJOK. Sebelumnya kolom mapel itu kosong di Status Penilaian dan Cetak Rapor milik wali kelas, padahal di admin sudah terisi.
- Nilai mapel guru lain di tempat wali kelas selalu mengikuti admin dan hanya untuk dibaca. Wali kelas tetap hanya bisa mengisi mapel yang ia ajar.

## 0.5.0 (21 Desember 2026)

### Taraf Serap

- Menu baru Rapor → Taraf Serap untuk admin: Laporan Pencapaian Target Kurikulum dan Daya Serap per kelas.
- Rata-rata tiap mapel terisi otomatis dari nilai rapor. Admin boleh mengisi angka manual (mis. dari UAS/UKK); dikosongkan, angka kembali ke otomatis.
- Target kurikulum tiap mapel 100%, jadi daya serap sama dengan rata-rata nilai.
- Tab Rekap menampilkan semua kelas sekaligus. Unduh Excel berisi satu sheet per kelas lengkap dengan tanda tangan kepala sekolah dan guru kelas, ditambah sheet REKAP (target dan rata-rata per kelas) dengan tempat tanda tangan pengawas.

### Leger lebih rapi

- Leger Excel kini berjudul, mencantumkan sekolah, kelas, wali kelas, dan semester, dengan kolom No, Nama, nilai tiap mapel, Jumlah, Rata-rata, dan Peringkat.
- Tabel bergaris dengan judul kolom berwarna, baris rata-rata kelas di bawah, dan tanda tangan kepala sekolah serta wali kelas.
- Jumlah, rata-rata, dan peringkat ditulis sebagai rumus, jadi tetap benar kalau nilai diubah di Excel.

### Perbaikan

- Cetak rapor nilai tidak lagi menghasilkan halaman putih kosong. Dialog cetak baru dibuka setelah semua lembar selesai disusun.
- Nilai yang diimpor admin (mis. PAI dan PJOK dari file guru mapel) kini sampai ke guru saat guru menarik data lagi atau memuat ulang di browser. Baris yang di tempat guru masih kosong diisi dari admin. Nilai yang sudah diketik guru tetap tidak ditimpa.

## 0.4.0 (16 Desember 2026)

### Guru mengisi lewat browser

- Link Sesi Online dan Sesi Lokal kini bisa dibuka langsung di browser laptop atau HP, tanpa memasang aplikasi. Guru memasukkan PIN sesi (otomatis terisi dari link), username, dan password.
- Setiap isian nilai, data wali kelas, dan nilai ekskul tersimpan langsung ke laptop admin sekitar satu detik setelah guru berhenti mengetik. Tidak ada langkah tarik data atau kirim.
- Penanda di sidebar menunjukkan isian sudah tersimpan di admin, sedang dikirim, atau gagal (bisa diklik untuk mencoba lagi).
- Nilai dari browser tidak dikunci, jadi guru masih bisa memperbaikinya selama sesi terbuka. Nilai yang sudah dikunci admin tetap tidak bisa diubah.
- Lewat browser, guru hanya bisa menyentuh data pembelajarannya sendiri. Database admin tidak bisa diakses langsung dari browser.
- Menutup sesi membuat guru yang masih membuka browser kembali ke layar masuk.
- Pesan WhatsApp dari halaman Sesi Online sekarang mengajak guru membuka link di browser.
- Sinkron lewat Google Drive tetap memerlukan aplikasi NILAPOR di laptop atau HP guru.

## 0.3.0 (13 Desember 2026)

### Aplikasi Android untuk guru

- NILAPOR kini tersedia untuk HP Android (64-bit, Android 7 ke atas), khusus guru. Unduh APK-nya di halaman Rilis.
- Di HP, Input Nilai, Nilai Ekskul, Kelas Saya, dan Kokurikuler tampil sebagai kartu per siswa yang mudah diketuk. Di laptop tetap berupa tabel.
- Tombol di bagian atas halaman pindah ke baris sendiri saat layar sempit, jadi tidak ada yang terpotong.

### Sinkron lewat Google Drive

- Menu baru Sinkron Drive untuk admin: paket data guru dititipkan di folder Google Drive, jadi laptop admin tidak perlu menyala saat guru menarik data atau mengirim nilai.
- Cukup satu link folder. Subfolder Paket dan Kiriman dicari sendiri, atau satu folder saja juga bisa.
- Paket dan kiriman terenkripsi. Bagian setiap guru hanya terbuka dengan password guru itu, dan Kode Paket bisa dinyalakan sebagai pengaman tambahan.
- Dengan skrip penghubung Apps Script, paket langsung terunggah saat dibuat dan guru cukup menekan Kirim ke Drive.
- Admin memeriksa kiriman dulu (baru, versi lama, atau sudah masuk), lalu menerapkannya. Riwayatnya tercatat.
- Di Sinkron ke Admin, guru memilih Sesi Online atau Google Drive.

### Deskripsi dan TP

- Deskripsi capaian menjadi satu kalimat sesuai EYD: huruf awal kapital, koma sebelum "dan", bagian perlu bantuan disambung "serta", diakhiri titik.
- Deskripsi disusun dari TP utuh sebanyak yang muat dalam batas panjang (bawaan 300 karakter, batas Dapodik). Kalimat tidak pernah terpotong.
- Cetak Rapor punya pengaturan panjang maksimal deskripsi dan target jumlah lembar, serta peringatan rapor yang melebihi target.
- Template Excel TP menolak teks lebih dari 100 karakter.
- Import TP mengenali mapel dari kode di baris 2, nama mapel, atau cabang seni sekolah.
- Guru boleh mengubah teks TP dari admin. Perubahannya ikut terkirim ke admin bersama nilai.

### Kokurikuler

- 88 contoh kegiatan kokurikuler untuk kelas 1 sampai 6, bisa dipilih saat menambah kegiatan lalu disesuaikan.
- Capaian bisa diisi untuk semua siswa sekaligus per dimensi lewat menu di judul kolom.

### Kirim ke Dapodik

- Nilai dikirim satu per satu dan gangguan sementara dicoba ulang sekali, karena Dapodik menolak kiriman bersamaan.
- Kotak hasil menyebut mapel dan siswa yang gagal beserta pesan Dapodik. Kotak proses tidak bisa tertutup saat pengiriman berjalan.
- Nomor urut mata evaluasi mengikuti urutan mapel di rapor.
- Mata evaluasi semester baru memakai akun Operator Sekolah dari Dapodik.

### Perbaikan

- Tarik Data lewat Sesi Online di laptop guru kembali berfungsi.

## 0.2.0 (13 Desember 2026)

### Isi rapor lewat Excel

- Kelengkapan Rapor punya tombol Unduh Template dan Import Excel: kehadiran, catatan wali kelas, dan kenaikan kelas semua siswa bisa diisi sekaligus di Excel. Admin mendapat satu file berisi semua kelas, satu sheet per kelas.
- Nilai Ekstrakurikuler juga bisa diisi lewat template: predikat (SB, B, C, K, atau tulisan lengkapnya) dan keterangan, satu sheet per ekskul.
- Di catatan wali kelas, tulis {nama} untuk diganti nama panggilan siswa.
- Sel kosong di file tidak mengubah isian yang sudah ada, tanda - mengosongkannya. Sebelum disimpan, NILAPOR menyebut berapa siswa yang berubah dan isian mana yang dilewati karena salah.

## 0.1.0 (13 Desember 2026)

### Logo dan tampilan

- Logo baru: huruf N dengan batang nilai yang naik, sekeluarga dengan logo NILUJI.
- Halaman Tentang berisi info aplikasi, tautan situs, dan riwayat perubahan ini.
- Grup menu di sidebar langsung terbuka, dan nama menu yang panjang tidak terpotong lagi.
- Ikon menu tampil semua, termasuk saat laptop tidak tersambung ke internet.
- Tabel Siswa dan Guru mengikuti tinggi layar, dan kolom tombol tidak lagi menutupi kolom lain.
- Kolom tanggal memakai pemilih tanggal berbahasa Indonesia.
- Halaman masuk lebih rapi, tanpa tautan sisa dari aplikasi lain.

### Cetak rapor

- Rapor tidak bisa dicetak selama masih ada nilai atau capaian yang kosong. Halaman Cetak menyebut berapa siswa yang belum lengkap dan mapel mana saja yang nilainya belum masuk.
- Kehadiran, catatan wali kelas, dan kenaikan kelas yang belum diisi hanya menjadi peringatan, rapor tetap bisa dicetak.
- Cetak semua kelas sekaligus memeriksa setiap kelas lebih dulu.
- Halaman Cetak tidak lagi bergulir ganda: pengaturan dan pratinjau masing-masing punya gulir sendiri.

### Akun pengguna

- Generate Pengguna bisa memilih: semua guru dan siswa, hanya guru, atau hanya siswa.
- Pilihan guru sederhana: username nama depan guru dan password "guru", supaya mudah diingat. Guru tetap disarankan mengganti password setelah masuk.
- Kartu Akun guru bisa mencetak password bawaan atau password "guru", sesuai cara akunnya dibuat.

### Perbaikan

- Jendela konfirmasi dan pesan gagal kembali muncul. Sebelumnya tombol seperti Tutup Sesi tidak bereaksi karena jendela konfirmasinya tidak pernah tampil.
- Urutan mapel di Status Penilaian mengikuti urutan rapor (IPAS di tempat yang benar).
- Kirim nilai ke Dapodik berhenti dengan pesan yang jelas kalau Dapodik belum punya mata evaluasi rapor untuk semester itu, dan tidak lagi membuat data ganda saat pembacaan nilai Dapodik gagal.

### Dasar aplikasi

- NILAPOR berdiri sendiri, terpisah dari NILUJI: rapor SD Kurikulum Merdeka yang berjalan di laptop sekolah dan mengambil data dari Web Service Dapodik.
- Proses yang membaca atau menulis data berjalan di latar belakang supaya jendela tidak membeku.
- Izin aplikasi dibuat seminimal mungkin.

### Pembaruan aplikasi

- Saat dibuka dan tersambung ke internet, NILAPOR memeriksa versi baru lalu menawarkan tombol Update sekarang beserta daftar perubahannya. Tidak ada yang diunduh sebelum pengguna setuju.
- Tombol Cek pembaruan di halaman Tentang untuk memeriksa kapan saja.
- File pembaruan ditandatangani dan diperiksa sebelum dipasang. Nilai, rapor, dan backup tetap aman.
