---
title: "NILAPOR: Aplikasi Nilai dan Rapor SD Gratis, Terhubung Dapodik"
description: Aplikasi rapor SD Kurikulum Merdeka gratis di laptop sekolah. Data ditarik dari Dapodik, guru mengisi nilai dari rumah, dan rapor dicetak per kelas.
---

::u-page-hero{class="dark:bg-gradient-to-b from-neutral-900 to-neutral-950"}
---
orientation: horizontal
---
#top
:hero-background

#title
Rapor SD [langsung dari data Dapodik]{.text-primary}, dicetak dari laptop sekolah.

#description
**NILAPOR** mengambil data guru, kelas, dan siswa dari Dapodik. Guru mengisi nilai, wali kelas melengkapi, lalu rapor dicetak per kelas. Datanya tersimpan di laptop sekolah.

#links
  :::u-button
  ---
  to: /rilis
  size: xl
  icon: i-lucide-download
  ---
  Unduh gratis
  :::

  :::u-button
  ---
  color: neutral
  variant: outline
  size: xl
  to: /memulai/instalasi
  trailing-icon: i-lucide-arrow-right
  ---
  Baca panduan
  :::

#default
  :alur-nilapor
::

::u-page-section
#default
  :::versi-baru{nama="NILAPOR" catatan="/rilis"}
  :::
::

::u-page-section
#title
Seperti ini tampilannya saat dipakai

#description
Gambar disederhanakan dan memakai data contoh.

#default
  :::cara-kerja
  ---
  langkah:
    - ikon: i-lucide-refresh-cw
      judul: Admin menarik data
      teks: Isi koneksi Dapodik sekali. Guru, kelas, dan siswa masuk tanpa diketik ulang.
      to: /memulai/hubungkan-dapodik
      layar:
        jenis: formulir
        judul: Koneksi Web Service
        isian:
          - { label: IP Server Dapodik, nilai: localhost }
          - { label: Port, nilai: "5774" }
          - { label: NPSN Sekolah, nilai: "10000001" }
        tombol: Tarik data
        hasil: Data sekolah diterima
    - ikon: i-lucide-square-pen
      judul: Guru mengisi nilai
      teks: Dari laptop, HP, atau browser di rumah. Isian tersimpan ke laptop admin.
      to: /panduan-guru/input-nilai
      layar:
        jenis: tabel
        judul: Nilai Rapor, Matematika Kelas 5
        kolom: [Siswa, Nilai, TP 1, TP 2]
        baris:
          - [Siswa A, "88", "ok:✓", "tunggu:!"]
          - [Siswa B, "92", "ok:✓", "tunggu:!"]
          - [Siswa C, "79", "tunggu:!", "ok:✓"]
        hasil: Tersimpan di admin 10.42
    - ikon: i-lucide-list-checks
      judul: Wali kelas mengecek
      teks: Mapel yang belum lengkap langsung terlihat, jadi rapor kosong tidak ikut tercetak.
      to: /wali-kelas/kelengkapan-rapor
      layar:
        jenis: tabel
        judul: Status Penilaian Kelas 5
        kolom: [Mata pelajaran, Dinilai, Status]
        baris:
          - [Matematika, "28/28", "ok:Lengkap"]
          - [Bahasa Indonesia, "28/28", "ok:Lengkap"]
          - [PJOK, "20/28", "tunggu:Kurang 8"]
          - [Seni Rupa, "0/28", "salah:Belum diisi"]
    - ikon: i-lucide-printer
      judul: Rapor dicetak
      teks: Cetak atau simpan PDF untuk satu siswa, satu kelas, atau semua kelas sekaligus.
      to: /wali-kelas/cetak-rapor
      layar:
        jenis: dokumen
        kop: SD Negeri Contoh
        judul: LAPORAN HASIL BELAJAR
        isian:
          - { label: Nama, nilai: Siswa A }
          - { label: Matematika, nilai: "88" }
          - { label: Bahasa Indonesia, nilai: "85" }
          - { label: IPAS, nilai: "90" }
        ttd: Wali Kelas
  ---
  :::
::

::u-page-section
#title
Guru bebas memilih cara mengisi

#description
Hasilnya sama-sama masuk ke laptop admin.

#features
  :::u-page-feature
  ---
  icon: i-lucide-globe
  to: /panduan-guru/lewat-browser
  ---
  #title
  Lewat browser

  #description
  Paling cepat. Buka link dari admin, masukkan PIN, lalu isi. Tidak perlu memasang apa pun.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-laptop
  to: /panduan-guru/laptop-guru
  ---
  #title
  Lewat laptop sendiri

  #description
  Tarik data kelas sekali, isi tanpa internet, lalu kirim saat admin membuka sesi.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-smartphone
  to: /panduan-guru/isi-dari-hp
  ---
  #title
  Lewat HP Android

  #description
  Data ditarik dan dikirim lewat Google Drive, jadi laptop admin boleh mati.
  :::
::

::u-page-section
#title
Pekerjaan admin ikut selesai

#features
  :::u-page-feature
  ---
  icon: i-lucide-upload
  to: /admin/kirim-ke-dapodik
  ---
  #title
  Kirim nilai ke Dapodik

  #description
  Mata evaluasi dan nilai rapor yang sudah final dikirim lewat Web Service.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-chart-column
  to: /admin/taraf-serap
  ---
  #title
  Taraf Serap

  #description
  Laporan daya serap per kelas dan rekapnya dihitung dari nilai rapor.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-arrow-right-left
  to: /admin/pindah-data-kelas
  ---
  #title
  Pindah Data Kelas

  #description
  Rapor yang diisi di laptop wali kelas dipindahkan ke laptop operator dalam satu file.
  :::
::

::u-page-section
#title
Satu keluarga aplikasi sekolah

#description
Masing-masing gratis dan bisa dipakai sendiri-sendiri.

#default
  :::keluarga-aplikasi{ini="NILAPOR"}
  :::
::

::u-page-section
  :::u-page-c-t-a
  ---
  links:
    - label: Unduh NILAPOR
      to: '/rilis'
      trailingIcon: i-lucide-download
    - label: Langkah persiapan semester
      to: '/memulai/persiapan-semester'
      variant: subtle
      icon: i-lucide-list-checks
    - label: Dibuat oleh Dinar Permadi (permadi.dev)
      to: 'https://permadi.dev'
      target: '_blank'
      variant: ghost
      icon: i-lucide-globe
  title: Siapkan rapor semester ini
  description: Gratis dan bersumber terbuka (lisensi MIT).
  ---
  :::
::
