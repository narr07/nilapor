# Situs NILAPOR

Situs panduan dan unduhan NILAPOR (Nuxt Content + Nuxt UI), online di `https://nilapor.permadi.dev` lewat Cloudflare Pages (project `nilapor`).

```bash
bun install
bun run dev          # http://localhost:3005
bun run generate     # situs statis di .output/public
bun scripts/og-image.ts   # buat ulang public/og-image.png
bun run deploy       # generate + unggah ke Cloudflare Pages
```

- Isi panduan ada di `content/`. Halaman beranda: `content/index.md`.
- Halaman Rilis membaca `../CHANGELOG.md`, jadi catatan perubahan cukup ditulis sekali di CHANGELOG aplikasi.
- Alamat situs bisa diganti lewat `NUXT_PUBLIC_SITE_URL`.
- Deploy butuh `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID`, atau `CLOUDFLARE_ENV_FILE` yang menunjuk ke berkas kredensial di luar repo. Jangan simpan token di repo.
- Domain `nilapor.permadi.dev` adalah CNAME (proxied) ke `nilapor.pages.dev` di zona permadi.dev.
