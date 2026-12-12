# Changelog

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
