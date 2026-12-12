---
title: "NILAPOR: Aplikasi Nilai dan Rapor SD Gratis, Terhubung Dapodik"
description: Aplikasi rapor SD Kurikulum Merdeka gratis yang berjalan di laptop sekolah. Data ditarik dari Web Service Dapodik, guru mengisi nilai dari rumah, dan rapor dicetak per kelas.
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
**NILAPOR** menarik data sekolah, guru, rombel, dan siswa dari Web Service Dapodik. Guru mengisi nilai dan capaian, wali kelas melengkapi kehadiran dan catatan, lalu rapor dicetak per kelas. Semua data tersimpan di laptop sekolah, tidak di server internet.

#links
  :::u-button
  ---
  to: /memulai/instalasi
  size: xl
  trailing-icon: i-lucide-arrow-right
  ---
  Mulai Panduan
  :::

  :::u-button
  ---
  icon: i-lucide-download
  color: neutral
  variant: outline
  size: xl
  to: /rilis
  ---
  Unduh Installer
  :::

#default
  :::prose-pre
  ---
  code: |
    [Laptop admin: Dapodik + NILAPOR]
      ├── Data induk : Web Service Dapodik (sekolah, guru, rombel, siswa)
      ├── Penilaian  : TP, nilai, capaian, ekskul, kokurikuler
      ├── Sesi Online: guru tarik data & kirim nilai lewat link + PIN
      └── Hasil      : leger, rapor per kelas, transkrip, kirim ke Dapodik
  filename: Alur data NILAPOR
  ---

  ```txt [Alur data NILAPOR]
  [Laptop admin: Dapodik + NILAPOR]
    ├── Data induk : Web Service Dapodik (sekolah, guru, rombel, siswa)
    ├── Penilaian  : TP, nilai, capaian, ekskul, kokurikuler
    ├── Sesi Online: guru tarik data & kirim nilai lewat link + PIN
    └── Hasil      : leger, rapor per kelas, transkrip, kirim ke Dapodik
  ```
  :::
::

::u-page-section{class="dark:bg-neutral-950"}
#title
Dibuat untuk pekerjaan rapor di SD

#links
  :::u-button
  ---
  color: neutral
  size: lg
  to: /memulai/persiapan-semester
  trailingIcon: i-lucide-arrow-right
  variant: subtle
  ---
  Lihat langkah persiapan semester
  :::

#features
  :::u-page-feature
  ---
  icon: i-lucide-refresh-cw
  ---
  #title
  Tarik data dari Dapodik

  #description
  Isi IP, port, NPSN, dan key Web Service sekali. Sekolah, guru, rombel, pembelajaran, dan siswa ditarik sekaligus, tanpa mengetik ulang.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-globe
  ---
  #title
  Guru mengisi dari rumah

  #description
  Admin membuka Sesi Online sementara. Guru menarik data kelasnya, mengisi nilai di laptop sendiri, lalu mengirimnya kembali dengan link dan PIN.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-list-checks
  ---
  #title
  Status penilaian per kelas

  #description
  Lihat mapel dan kelas mana yang nilainya belum masuk dalam satu tabel, lengkap dengan persentase siswa yang sudah dinilai.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-lock
  ---
  #title
  Rapor kosong tidak tercetak

  #description
  Cetak rapor terkunci selama masih ada nilai atau capaian yang kosong. Halaman Cetak menyebut mapel dan jumlah siswa yang belum dinilai.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-printer
  ---
  #title
  Leger, rapor, dan transkrip

  #description
  Cetak leger, pelengkap rapor, dan rapor satu kelas atau semua kelas sekaligus. Transkrip nilai ijazah kelas 6 ada di halaman yang sama.
  :::

  :::u-page-feature
  ---
  icon: i-lucide-upload
  ---
  #title
  Kirim nilai ke Dapodik

  #description
  Setelah rapor final, mata evaluasi dan nilai rapor dikirim kembali ke Dapodik lewat Web Service dalam satu langkah.
  :::
::

::u-page-section{class="dark:bg-gradient-to-b from-neutral-950 to-neutral-900"}
  :::u-page-c-t-a
  ---
  links:
    - label: Unduh NILAPOR
      to: '/rilis'
      trailingIcon: i-lucide-download
    - label: Baca Panduan Instalasi
      to: '/memulai/instalasi'
      variant: subtle
      icon: i-lucide-book-open
    - label: Dibuat oleh Dinar Permadi (permadi.dev)
      to: 'https://permadi.dev'
      target: '_blank'
      variant: ghost
      icon: i-lucide-globe
  title: Siap menyiapkan rapor semester ini?
  description: Gratis untuk sekolah (lisensi MIT). Sekeluarga dengan NILUJI, aplikasi ujian CBT offline untuk sekolah.
  class: dark:bg-neutral-950
  ---

  :stars-bg
  :::
::
