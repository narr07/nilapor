<script setup lang="ts">
	import { invoke } from "@tauri-apps/api/core";

	// Sinkron lewat Google Drive (tanpa admin standby): admin membuat Paket Guru terenkripsi dan
	// mengunggahnya ke folder Drive publik, guru menarik dari link itu, lalu mengunggah File Kiriman
	// ke folder Kiriman. Admin menarik kiriman di sini, melihat pratinjau, lalu menerapkannya.
	// Pasangannya di Rust: src-tauri/src/drive.rs.

	interface HasilPaket { path: string, guru: number, lewati: string[], lemah: string[], pakaiKode: boolean, dibuat: string, ukuran: number }
	interface Susunan { susunan: "dua" | "satu", paketUrl: string, kirimanUrl: string, paketNama: string | null, kirimanNama: string | null }
	interface Kiriman { id: string, guru?: string, jenis?: string, dibuat?: string, ringkasan?: string, status: "baru" | "lama" | "sudah" | "gagal", pesan?: string, file?: string }

	const db = useDb();
	const swal = useSwal();
	const toast = useToast();
	const { session } = useAuth();

	// Satu link folder induk; subfolder Paket & Kiriman dicari otomatis (tanpa subfolder = satu folder).
	const atur = reactive({ folder: "", kode: "", pakaiKode: false, paketUrl: "", kirimanUrl: "", relay: "", token: "" });
	// Penghubung Apps Script (opsional): paket & kiriman langsung terunggah tanpa unggah manual.
	const relayInfo = ref<{ folder: string, admin: boolean }>();
	const mengecekRelay = ref(false);
	const paketTerunggah = ref<boolean | string>(false);
	const skrip = computed(() => skripPenghubung(idFolderDrive(atur.folder), atur.token));
	const susunan = ref<Susunan>();
	const membaca = ref(false);
	const kodeDipakai = computed(() => (atur.pakaiKode ? atur.kode : ""));
	const paket = ref<HasilPaket>();
	const membuat = ref(false);
	const memeriksa = ref(false);
	const menerapkan = ref(false);
	const kiriman = ref<Kiriman[]>([]);
	const dipilih = ref<string[]>([]);

	// Tanpa huruf/angka yang mirip (O/0, I/1, L) supaya tidak salah ketik.
	function kodeBaru() {
		const abjad = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
		const acak = crypto.getRandomValues(new Uint32Array(12));
		const s = Array.from(acak, n => abjad[n % abjad.length]).join("");
		return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
	}

	onMounted(async () => {
		atur.folder = (await db.getSetting("drive_folder_url")) ?? "";
		atur.kode = (await db.getSetting("drive_kode_admin")) ?? "";
		atur.pakaiKode = (await db.getSetting("drive_pakai_kode")) === "1";
		atur.paketUrl = (await db.getSetting("drive_paket_url")) ?? "";
		atur.kirimanUrl = (await db.getSetting("drive_kiriman_url_admin")) ?? "";
		if (!atur.kode) {
			atur.kode = kodeBaru();
			await db.setSetting("drive_kode_admin", atur.kode);
		}
		atur.relay = (await db.getSetting("drive_relay_url")) ?? "";
		atur.token = (await db.getSetting("drive_relay_token")) ?? "";
		if (!atur.token) {
			atur.token = tokenAcak();
			await db.setSetting("drive_relay_token", atur.token);
		}
		if (atur.relay)
			cekRelay(true);
		if (atur.folder)
			bacaFolder(true);
	});

	const linkDrive = (v: string) => !v.trim() || /^https:\/\/drive\.google\.com\//.test(v.trim());

	async function bacaFolder(diam = false) {
		const url = atur.folder.trim();
		await db.setSetting("drive_folder_url", url);
		susunan.value = undefined;
		if (!url)
			return;
		membaca.value = true;
		try {
			susunan.value = await invoke<Susunan>("drive_baca_folder", { url });
			atur.paketUrl = susunan.value.paketUrl;
			atur.kirimanUrl = susunan.value.kirimanUrl;
			await db.setSetting("drive_paket_url", atur.paketUrl);
			await db.setSetting("drive_kiriman_url_admin", atur.kirimanUrl);
		}
		catch (e) {
			if (!diam)
				swal.error("Folder Drive tidak bisa dibaca", pesanError(e));
		}
		finally {
			membaca.value = false;
		}
	}

	async function cekRelay(diam = false) {
		const url = atur.relay.trim();
		await db.setSetting("drive_relay_url", url);
		relayInfo.value = undefined;
		if (!url)
			return;
		mengecekRelay.value = true;
		try {
			relayInfo.value = await invoke<{ folder: string, admin: boolean }>("drive_relay_info", { url, token: atur.token });
			if (!relayInfo.value.admin && !diam)
				swal.error("Token admin tidak cocok", "Skrip yang terpasang memakai token lain. Salin ulang skrip dari halaman ini, tempel di Apps Script, lalu Kelola deployment → Edit → Versi baru → Terapkan.");
			// Skrip membuat subfolder Paket & Kiriman kalau belum ada.
			if (atur.folder)
				await bacaFolder(true);
		}
		catch (e) {
			if (!diam)
				swal.error("Penghubung belum bisa dipakai", pesanError(e));
		}
		finally {
			mengecekRelay.value = false;
		}
	}

	async function ubahPakaiKode(v: boolean) {
		atur.pakaiKode = v;
		await db.setSetting("drive_pakai_kode", v ? "1" : "0");
		paket.value = undefined;
	}

	async function gantiKode() {
		const ok = await swal.confirm(
			"Buat Kode Paket baru?",
			"Paket dan file kiriman yang dibuat dengan kode lama tidak bisa dibuka lagi. Setelah ini buat paket ulang, unggah, dan kirim kode baru ke guru.",
			"Buat Kode Baru"
		);
		if (!ok)
			return;
		atur.kode = kodeBaru();
		await db.setSetting("drive_kode_admin", atur.kode);
		paket.value = undefined;
	}

	async function salin(text: string, label: string) {
		await navigator.clipboard.writeText(text);
		toast.add({ title: `${label} disalin`, color: "success", icon: "lucide:copy-check" });
	}

	async function bukaFolder(url: string) {
		try {
			await invoke("drive_buka_folder", { url });
		}
		catch (e) {
			swal.error("Gagal membuka folder", pesanError(e));
		}
	}

	async function buatPaket() {
		if (!atur.folder.trim()) {
			swal.error("Link folder belum diisi", "Buat folder NILAPOR di Google Drive dulu (lihat petunjuk), lalu tempel link-nya.");
			return;
		}
		if (!susunan.value)
			await bacaFolder();
		if (!atur.kirimanUrl)
			return;
		membuat.value = true;
		try {
			paketTerunggah.value = false;
			paket.value = await invoke<HasilPaket>("drive_buat_paket", { kode: kodeDipakai.value, kirimanUrl: atur.kirimanUrl.trim(), relayUrl: atur.relay.trim() || null });
			if (atur.relay.trim()) {
				try {
					await invoke("drive_unggah", { url: atur.relay.trim(), path: paket.value.path, jenis: "paket", token: atur.token });
					paketTerunggah.value = true;
					return;
				}
				catch (e) {
					paketTerunggah.value = pesanError(e);
				}
			}
			await invoke("reveal_file", { path: paket.value.path }).catch(() => {});
			if (atur.paketUrl)
				await bukaFolder(atur.paketUrl);
		}
		catch (e) {
			swal.error("Gagal membuat paket", pesanError(e));
		}
		finally {
			membuat.value = false;
		}
	}

	const pesanGuru = computed(() => [
		`*Data rapor ${session.value?.sekolahNama ?? ""} lewat Google Drive*`,
		"Buka NILAPOR di laptop atau HP Android → Tarik data (atau menu Sinkron ke Admin) → pilih Google Drive, lalu isi:",
		`Link: ${atur.folder || "(link folder NILAPOR)"}`,
		...(atur.pakaiKode ? ["Kode Paket: dikirim terpisah oleh operator"] : []),
		"Login pakai username & password guru masing-masing.",
		"",
		atur.relay
			? "Setelah nilai lengkap, buka Sinkron ke Admin lalu tekan Kirim ke Drive."
			: "Setelah nilai lengkap, tekan Buat File Kiriman lalu unggah filenya ke folder Kiriman yang terbuka di browser.",
		"",
		"Belum punya aplikasinya? Unduh di nilapor.permadi.dev/rilis"
	].join("\n"));

	// ===== Kiriman guru =====
	async function periksa(files?: [string, number[]][]) {
		memeriksa.value = true;
		try {
			kiriman.value = await invoke<Kiriman[]>("drive_periksa_kiriman", {
				kode: kodeDipakai.value,
				url: files ? null : (atur.relay.trim() || atur.folder.trim()),
				files: files ?? null
			});
			dipilih.value = kiriman.value.filter(k => k.status === "baru").map(k => k.id);
			if (!kiriman.value.length)
				toast.add({ title: "Belum ada file kiriman", description: "Folder Kiriman masih kosong.", color: "neutral" });
		}
		catch (e) {
			swal.error("Gagal memeriksa kiriman", pesanError(e));
		}
		finally {
			memeriksa.value = false;
		}
	}

	const fileInput = ref<HTMLInputElement>();
	async function pilihFile(e: Event) {
		const el = e.target as HTMLInputElement;
		const files = [...(el.files ?? [])];
		el.value = "";
		if (files.length)
			await periksa(await Promise.all(files.map(async f => [f.name, Array.from(new Uint8Array(await f.arrayBuffer()))] as [string, number[]])));
	}

	async function terapkan() {
		if (!dipilih.value.length)
			return;
		menerapkan.value = true;
		try {
			const hasil = await invoke<{ id: string, ok: boolean, pesan: string | null }[]>("drive_terapkan", { ids: dipilih.value });
			const gagal = hasil.filter(h => !h.ok);
			const nama = (id: string) => kiriman.value.find(k => k.id === id);
			for (const h of hasil) {
				const k = nama(h.id);
				if (k)
					Object.assign(k, h.ok ? { status: "sudah", pesan: undefined } : { status: "gagal", pesan: h.pesan ?? "Gagal" });
			}
			dipilih.value = [];
			await swal.fire({
				type: gagal.length ? "warning" : "success",
				title: "Kiriman diterapkan",
				text: `${hasil.length - gagal.length} kiriman masuk ke data admin.${gagal.length ? `\n\n${gagal.length} gagal:\n${gagal.slice(0, 8).map(g => `• ${nama(g.id)?.guru ?? ""}: ${g.pesan}`).join("\n")}` : ""}`
			});
		}
		catch (e) {
			swal.error("Gagal menerapkan", pesanError(e));
		}
		finally {
			menerapkan.value = false;
		}
	}

	const STATUS: Record<Kiriman["status"], { label: string, color: "primary" | "neutral" | "success" | "error", tip: string }> = {
		baru: { label: "Baru", color: "primary", tip: "Belum pernah diterapkan" },
		lama: { label: "Versi lama", color: "neutral", tip: "Sudah ada kiriman yang lebih baru dari guru ini untuk kelas/mapel yang sama. Jangan diterapkan supaya data baru tidak tertimpa." },
		sudah: { label: "Sudah masuk", color: "success", tip: "File ini sudah pernah diterapkan" },
		gagal: { label: "Ditolak", color: "error", tip: "File tidak bisa dibuka atau tidak lolos pemeriksaan" }
	};
	const JENIS: Record<string, string> = { "kirim": "Nilai mapel", "kirim-walas": "Wali kelas", "kirim-ekskul": "Ekskul" };
	const toggle = (id: string) => (dipilih.value = dipilih.value.includes(id) ? dipilih.value.filter(x => x !== id) : [...dipilih.value, id]);
</script>

<template>
	<ErPage id="sinkron-drive" title="Sinkron lewat Google Drive">
		<div class="space-y-6">
			<UAlert
				color="neutral"
				variant="subtle"
				icon="lucide:info"
				title="Tanpa laptop admin standby"
				description="Paket untuk guru dan kiriman dari guru dititipkan di Google Drive dalam bentuk file terenkripsi. Bagian tiap guru hanya terbuka dengan password guru itu (ditambah Kode Paket kalau dinyalakan), dan kiriman yang dipalsukan atau diubah orang lain akan ditolak. Sesi Online tetap bisa dipakai kapan saja."
			/>

			<PanelCard title="Pengaturan" icon="lucide:settings" description="Sekali saja di awal semester">
				<div class="space-y-4">
					<details class="rounded-md border border-default p-3 text-sm">
						<summary class="cursor-pointer font-medium">
							Cara menyiapkan folder di Google Drive
						</summary>
						<ol class="mt-2 list-decimal space-y-1 ps-5 text-muted">
							<li>Buat folder <b>NILAPOR</b>, lalu di dalamnya buat dua folder: <b>Paket</b> dan <b>Kiriman</b>.</li>
							<li>Folder NILAPOR: Bagikan → Akses umum <b>Siapa saja yang memiliki link</b>, peran <b>Pelihat</b>.</li>
							<li>Folder Kiriman: Bagikan → <b>Siapa saja yang memiliki link</b>, peran <b>Editor</b>, supaya guru bisa mengunggah. Folder Paket cukup Pelihat, jadi file paket tidak bisa dihapus orang lain.</li>
							<li>Salin link folder <b>NILAPOR</b> ke kolom di bawah. Guru juga cukup diberi link ini.</li>
							<li>Mau lebih sederhana? Satu folder saja tanpa subfolder juga bisa, dibagikan sebagai Editor.</li>
							<li>Guru harus masuk ke akun Google di browser saat mengunggah. Nama pengunggah tercatat di Drive.</li>
						</ol>
					</details>
					<UFormField label="Link folder NILAPOR di Google Drive" :error="linkDrive(atur.folder) ? undefined : 'Harus link Google Drive (drive.google.com)'">
						<div class="flex flex-wrap gap-2">
							<UInput
								v-model="atur.folder"
								icon="lucide:folder"
								placeholder="drive.google.com/drive/folders/…"
								class="min-w-72 flex-1"
								@change="bacaFolder()" />
							<UButton
								variant="soft"
								icon="lucide:folder-search"
								:loading="membaca"
								:disabled="!atur.folder"
								@click="bacaFolder()">
								Periksa folder
							</UButton>
						</div>
					</UFormField>
					<UAlert
						v-if="susunan"
						:color="susunan.susunan === 'dua' ? 'success' : 'info'"
						variant="subtle"
						icon="lucide:folder-tree"
						:title="susunan.susunan === 'dua' ? `Ditemukan subfolder ${susunan.paketNama} dan ${susunan.kirimanNama}` : 'Satu folder untuk paket dan kiriman'"
						:description="susunan.susunan === 'dua' ? 'Paket diunggah ke subfolder Paket, guru mengunggah kiriman ke subfolder Kiriman.' : 'Tidak ada subfolder Paket dan Kiriman, jadi semua file disimpan di folder ini. Pastikan folder dibagikan sebagai Editor.'"
					/>
					<div class="space-y-2 rounded-md border border-default p-3">
						<USwitch
							:model-value="atur.pakaiKode"
							label="Pakai Kode Paket (tambahan pengaman)"
							description="Tanpa kode, data tiap guru tetap terkunci dengan password guru itu sendiri. Kode berguna kalau link folder sampai tersebar ke luar sekolah."
							@update:model-value="ubahPakaiKode" />
						<div v-if="atur.pakaiKode" class="flex flex-wrap gap-2 ps-11">
							<UInput
								:model-value="atur.kode"
								readonly
								icon="lucide:key-round"
								class="w-56 font-mono"
								aria-label="Kode Paket" />
							<UButton
								variant="soft"
								icon="lucide:copy"
								@click="salin(atur.kode, 'Kode Paket')">
								Salin
							</UButton>
							<UButton
								variant="ghost"
								color="neutral"
								icon="lucide:refresh-cw"
								@click="gantiKode">
								Buat Kode Baru
							</UButton>
						</div>
					</div>
				</div>
			</PanelCard>

			<PanelCard title="Kirim otomatis ke Drive (disarankan)" icon="lucide:zap" description="Pasang sekali: paket dan kiriman guru langsung masuk ke Drive tanpa unggah manual">
				<div class="space-y-4">
					<ol class="list-decimal space-y-1 ps-5 text-sm text-muted">
						<li>Isi dulu link folder NILAPOR di atas, lalu tekan <b>Salin Skrip</b>.</li>
						<li>Buka <b>script.google.com</b> dengan akun Google pemilik folder → <b>Proyek baru</b> → hapus isinya → tempel skrip → simpan.</li>
						<li><b>Terapkan → Deployment baru</b> → jenis <b>Aplikasi web</b> → Jalankan sebagai: <b>Saya</b> → Yang memiliki akses: <b>Siapa saja</b> → Terapkan.</li>
						<li>Izinkan akses. Kalau muncul "Google belum memverifikasi aplikasi ini", pilih <b>Lanjutan → Buka (tidak aman)</b>. Itu normal untuk skrip buatan sendiri.</li>
						<li>Salin <b>URL aplikasi web</b> ke kolom di bawah, tekan <b>Tes</b>, lalu buat paket ulang supaya guru ikut memakai penghubung ini.</li>
					</ol>
					<div class="flex flex-wrap gap-2">
						<UButton
							variant="soft"
							icon="lucide:copy"
							:disabled="!idFolderDrive(atur.folder)"
							@click="salin(skrip, 'Skrip')">
							Salin Skrip
						</UButton>
						<UButton
							variant="ghost"
							icon="lucide:external-link"
							@click="bukaFolder('https://script.google.com/home')">
							Buka script.google.com
						</UButton>
					</div>
					<UFormField label="URL aplikasi web (penghubung)">
						<div class="flex flex-wrap gap-2">
							<UInput
								v-model="atur.relay"
								icon="lucide:plug"
								placeholder="script.google.com/macros/s/…/exec"
								class="min-w-72 flex-1"
								@change="cekRelay()" />
							<UButton
								variant="soft"
								icon="lucide:plug-zap"
								:loading="mengecekRelay"
								:disabled="!atur.relay"
								@click="cekRelay()">
								Tes
							</UButton>
						</div>
					</UFormField>
					<UAlert
						v-if="relayInfo"
						:color="relayInfo.admin ? 'success' : 'warning'"
						variant="subtle"
						icon="lucide:plug-zap"
						:title="relayInfo.admin ? `Penghubung aktif untuk folder ${relayInfo.folder}` : 'Penghubung menjawab, tetapi token admin tidak cocok'"
						:description="relayInfo.admin ? 'Paket dan kiriman guru akan terunggah otomatis. Subfolder Paket dan Kiriman dibuat otomatis.' : 'Salin ulang skrip dari halaman ini lalu terapkan versi baru di Apps Script.'"
					/>
				</div>
			</PanelCard>

			<PanelCard title="1. Buat Paket Guru" icon="lucide:package" description="Ulangi setiap ada perubahan data dari admin (TP, pembelajaran, akun guru, kunci dibuka)">
				<div class="space-y-3">
					<div class="flex flex-wrap items-center gap-2">
						<UButton icon="lucide:package-plus" :loading="membuat" @click="buatPaket">
							Buat Paket Guru
						</UButton>
						<UButton
							v-if="atur.paketUrl"
							variant="soft"
							icon="lucide:folder-down"
							@click="bukaFolder(atur.paketUrl)">
							Buka folder Paket
						</UButton>
					</div>
					<template v-if="paket">
						<UAlert
							color="success"
							variant="subtle"
							icon="lucide:check"
							:title="`Paket untuk ${paket.guru} guru dibuat ${paket.dibuat} (${Math.ceil(paket.ukuran / 1024)} KB)`"
							:description="paketTerunggah === true
								? 'Sudah terunggah otomatis ke folder Paket di Drive (paket lama diganti). Guru tinggal Tarik Ulang.'
								: `${typeof paketTerunggah === 'string' ? `Unggah otomatis gagal (${paketTerunggah}). ` : ''}File: ${paket.path}. Unggah ke folder Paket. Kalau sudah ada paket lama, hapus yang lama.`"
						/>
						<UAlert
							v-if="paket.lemah.length"
							color="warning"
							variant="subtle"
							icon="lucide:shield-alert"
							:title="`${paket.lemah.length} guru masih memakai password yang mudah ditebak`"
							:description="`${paket.lemah.join(', ')}. Mereka tetap ikut paket. ${paket.pakaiKode ? 'Data mereka aman selama Kode Paket tidak tersebar.' : 'Siapa pun yang punya link folder dan menebak password itu bisa membuka data kelas mereka; nyalakan Kode Paket atau ganti password di menu Pengguna kalau ingin lebih aman.'}`"
						/>
						<UAlert
							v-if="paket.lewati.length"
							color="warning"
							variant="subtle"
							icon="lucide:user-x"
							:title="`${paket.lewati.length} guru tidak ikut paket`"
							:description="`${paket.lewati.join(', ')}.`"
						/>
					</template>
				</div>
			</PanelCard>

			<PanelCard title="Pesan untuk grup guru" icon="lucide:send">
				<pre class="whitespace-pre-wrap rounded-md bg-elevated p-3 text-sm">{{ pesanGuru }}</pre>
				<UButton
					class="mt-2"
					variant="soft"
					icon="lucide:copy"
					@click="salin(pesanGuru, 'Pesan')">
					Salin Pesan
				</UButton>
			</PanelCard>

			<PanelCard title="2. Tarik Kiriman Guru" icon="lucide:inbox" description="File dari folder Kiriman dibuka dan diperiksa dulu. Data admin baru berubah setelah Anda menekan Terapkan.">
				<div class="space-y-3">
					<div class="flex flex-wrap items-center gap-2">
						<UButton
							icon="lucide:cloud-download"
							:loading="memeriksa"
							:disabled="!atur.folder && !atur.relay"
							@click="periksa()">
							Periksa folder Kiriman
						</UButton>
						<UButton
							variant="soft"
							icon="lucide:file-up"
							:disabled="memeriksa"
							@click="fileInput?.click()">
							Pilih file kiriman
						</UButton>
						<input
							ref="fileInput"
							type="file"
							accept=".nilapor"
							multiple
							class="hidden"
							aria-label="Pilih file kiriman NILAPOR"
							@change="pilihFile">
						<UButton
							v-if="atur.kirimanUrl"
							variant="ghost"
							icon="lucide:folder-up"
							@click="bukaFolder(atur.kirimanUrl)">
							Buka folder Kiriman
						</UButton>
					</div>

					<ul v-if="kiriman.length" class="divide-y divide-default rounded-md border border-default">
						<li v-for="k in kiriman" :key="k.id" class="flex items-start gap-3 p-3 text-sm">
							<UCheckbox
								:model-value="dipilih.includes(k.id)"
								:disabled="k.status === 'gagal' || k.status === 'sudah'"
								:aria-label="`Pilih kiriman ${k.guru ?? k.file}`"
								class="mt-0.5"
								@update:model-value="toggle(k.id)" />
							<div class="min-w-0 flex-1">
								<p class="font-medium">
									{{ k.guru ?? k.file ?? "File tanpa nama" }}
									<span v-if="k.jenis" class="font-normal text-muted">· {{ JENIS[k.jenis] ?? k.jenis }} · dibuat {{ k.dibuat }}</span>
								</p>
								<p v-if="k.ringkasan" class="text-muted">
									{{ k.ringkasan }}
								</p>
								<p v-if="k.pesan" class="text-error">
									{{ k.pesan }}
								</p>
							</div>
							<UTooltip :text="STATUS[k.status].tip">
								<UBadge :color="STATUS[k.status].color" variant="subtle">
									{{ STATUS[k.status].label }}
								</UBadge>
							</UTooltip>
						</li>
					</ul>
					<div v-if="kiriman.length" class="flex items-center justify-end gap-2">
						<span class="text-xs text-muted">{{ dipilih.length }} dipilih</span>
						<UButton
							icon="lucide:check-check"
							:loading="menerapkan"
							:disabled="!dipilih.length"
							@click="terapkan">
							Terapkan ke Data Admin
						</UButton>
					</div>
				</div>
			</PanelCard>
		</div>
	</ErPage>
</template>
