// Skrip penghubung NILAPOR ↔ Google Drive (Apps Script, dipasang admin di akun Google sekolah).
// Drive menolak unggahan tanpa login; skrip ini berjalan atas nama admin, jadi aplikasi guru bisa
// mengirim file langsung tanpa login Google. Isi file tetap terenkripsi oleh NILAPOR, dan hanya
// pemegang token admin yang boleh mengganti paket. Pasangannya di Rust: drive.rs (relay).

export const idFolderDrive = (url: string) => url.match(/\/folders\/([\w-]{10,})/)?.[1] ?? "";

export function tokenAcak() {
	const abjad = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
	return Array.from(crypto.getRandomValues(new Uint32Array(32)), n => abjad[n % abjad.length]).join("");
}

export function skripPenghubung(folderId: string, token: string) {
	return `// Penghubung NILAPOR <-> Google Drive. Jangan ubah kecuali FOLDER_ID / TOKEN_ADMIN.
// Pasang: Terapkan > Deployment baru > Jenis: Aplikasi web > Jalankan sebagai: Saya,
// Yang memiliki akses: Siapa saja > Terapkan, lalu salin URL aplikasi web ke NILAPOR.
const FOLDER_ID = "${folderId}";
const TOKEN_ADMIN = "${token}";
const MAKS_BYTE = 10 * 1024 * 1024;

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    const induk = DriveApp.getFolderById(FOLDER_ID);
    const admin = q.token === TOKEN_ADMIN;
    if (q.aksi === "info") {
      sub(induk, "paket");
      sub(induk, "kiriman");
      return balas({ ok: true, folder: induk.getName(), admin: admin });
    }
    if (q.aksi === "daftar") {
      const it = sub(induk, q.jenis).getFiles();
      const file = [];
      while (it.hasNext()) {
        const x = it.next();
        if (/\\.nilapor$/i.test(x.getName())) file.push({ id: x.getId(), nama: x.getName() });
      }
      return balas({ ok: true, file: file });
    }
    if (q.aksi === "ambil") {
      const x = DriveApp.getFileById(String(q.id));
      if (!dalamInduk(x, induk)) return balas({ error: "File bukan bagian folder NILAPOR" });
      return balas({ ok: true, nama: x.getName(), data: Utilities.base64Encode(x.getBlob().getBytes()) });
    }
    if (q.aksi === "unggah") {
      const jenis = q.jenis === "paket" ? "paket" : "kiriman";
      if (jenis === "paket" && !admin) return balas({ error: "Hanya admin yang boleh mengunggah paket" });
      const nama = String(q.nama || "");
      if (!/^NILAPOR [A-Za-z0-9 ()._-]+\\.nilapor$/.test(nama)) return balas({ error: "Nama file tidak valid" });
      const bytes = Utilities.base64Decode(String(q.data || ""));
      if (!bytes.length || bytes.length > MAKS_BYTE) return balas({ error: "Ukuran file tidak valid" });
      const tujuan = sub(induk, jenis);
      if (jenis === "paket") {
        const lama = tujuan.getFilesByName(nama);
        while (lama.hasNext()) lama.next().setTrashed(true);
      }
      const f = tujuan.createFile(Utilities.newBlob(bytes, "application/octet-stream", nama));
      return balas({ ok: true, id: f.getId() });
    }
    return balas({ error: "Aksi tidak dikenal" });
  } catch (err) {
    return balas({ error: String(err) });
  }
}

function doGet() {
  return balas({ ok: true, info: "Penghubung NILAPOR aktif" });
}

function sub(induk, jenis) {
  const nama = jenis === "paket" ? "Paket" : "Kiriman";
  const it = induk.getFoldersByName(nama);
  return it.hasNext() ? it.next() : induk.createFolder(nama);
}

function dalamInduk(file, induk) {
  const id = induk.getId();
  const p = file.getParents();
  while (p.hasNext()) {
    const f = p.next();
    if (f.getId() === id) return true;
    const pp = f.getParents();
    while (pp.hasNext()) if (pp.next().getId() === id) return true;
  }
  return false;
}

function balas(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
`;
}
