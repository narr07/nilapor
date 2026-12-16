// Status simpan langsung ke admin saat NILAPOR dibuka lewat browser (lihat plugins/web.client.ts).
export interface StatusSimpan {
	status: "siap" | "menunggu" | "menyimpan" | "tersimpan" | "gagal"
	waktu: string
	galat: string
}

export function useSimpanBrowser() {
	return useState<StatusSimpan>("simpan-browser", () => ({ status: "siap", waktu: "", galat: "" }));
}
