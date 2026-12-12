# NILAPOR

Rapor SD Kurikulum Merdeka yang berjalan di laptop sekolah dan terhubung ke Web Service Dapodik. Aplikasi desktop Windows, dibangun dengan Nuxt 4, Nuxt UI, dan Tauri 2.

Panduan dan unduhan: **https://nilapor.permadi.dev**. Dibuat oleh [Dinar Permadi](https://permadi.dev), sekeluarga dengan [NILUJI](https://niluji.permadi.dev).

NILAPOR bukan aplikasi resmi Kemendikdasmen. Aplikasi ini memakai Web Service Dapodik yang sama dengan aplikasi rapor resmi untuk menarik data sekolah dan mengirim nilai.

## Fitur

- **Sinkron Dapodik.** Tarik sekolah, GTK, rombel, siswa, pembelajaran, dan ekskul dari Web Service Dapodik.
- **Penilaian.** Tujuan pembelajaran, nilai rapor per mapel, ekstrakurikuler, dan kokurikuler.
- **Rapor.** Kelengkapan wali kelas, cetak rapor dan pelengkap, leger Excel, serta transkrip ijazah.
- **Kirim ke Dapodik.** Daftarkan mata evaluasi dan kirim nilai rapor ke Dapodik.
- **Sesi Online.** Laptop admin membuka server kecil supaya guru bisa menarik data dan mengirim nilai dari laptop masing-masing, lewat jaringan sekolah atau tautan sementara.

## Menghubungkan ke Dapodik

1. Di Dapodik, buka **Pengaturan → Web Service**, lalu buat token dan izinkan IP laptop yang menjalankan NILAPOR.
2. Di NILAPOR, login sebagai admin, buka **Sinkron Dapodik**, lalu isi IP Dapodik (biasanya `localhost` kalau satu laptop), port `5774`, NPSN, dan token.
3. Klik **Tes Koneksi**. Kalau berhasil, muncul nama sekolah. Setelah itu tarik datanya.

## Pengembangan

Butuh [Bun](https://bun.sh) dan Rust (toolchain MSVC di Windows).

```bash
bun install
bun run desktop:dev      # jendela aplikasi + hot reload
bun run lint
bun run typecheck
bun run test             # tes logika (tes yang butuh Dapodik/DB dilewati otomatis)
bun run test:rust
bun run desktop:build    # installer di src-tauri/target/release/bundle
```

Data aplikasi tersimpan di `%APPDATA%\com.narr07.nilapor\nilapor.sqlite`. Untuk menguji dengan folder data lain, set `NILAPOR_DATA_DIR`.

## Situs panduan

Folder `docs/` berisi situs https://nilapor.permadi.dev (Nuxt Content). Lihat [docs/README.md](docs/README.md).

## Lisensi

MIT
