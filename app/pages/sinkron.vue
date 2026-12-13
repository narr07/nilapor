<script setup lang="ts">
	import { invoke } from "@tauri-apps/api/core";
	import type { JalurSinkron, KelasSiap } from "~/composables/useGuruSync";

	const hp = diAndroid();

	// Laptop guru ↔ laptop admin. Belum login = tarik data pertama kali; sudah login = tarik ulang,
	// cek TP, dan kirim nilai per kelas (hanya kalau semua mapel di kelas itu lengkap).
	definePageMeta({ layout: false });

	const { session, user, login, waliRombel, loadWali } = useAuth();
	const { tarik, tarikDrive, jalur: ambilJalur, kesiapan, kirim, kirimWalas, kirimEkskul, serverUrl } = useGuruSync();
	const { load: loadMode, adminLaptop } = useAppMode();
	const db = useDb();
	const swal = useSwal();

	const isian = reactive({ url: "", pin: "", username: "", password: "" });
	// Dua jalur ke admin: Sesi Online (link + PIN, admin harus standby) atau Google Drive (paket terenkripsi).
	const jalur = ref<JalurSinkron>("langsung");
	const drive = reactive({ url: "", kode: "", kirimanUrl: "", paketDibuat: "", relay: false });
	// Ada penghubung dari admin → kiriman langsung terunggah; tidak ada → buat file untuk diunggah manual.
	const labelKirimDrive = computed(() => (drive.relay ? "Kirim ke Drive" : "Buat File Kiriman"));
	const fileKirim = ref<Record<string, string>>({});
	const pilihJalur = [
		{ label: "Sesi Online", value: "langsung", icon: "lucide:globe" },
		{ label: "Google Drive", value: "drive", icon: "lucide:cloud" }
	];
	const busy = ref(false);
	const kelas = ref<KelasSiap[]>([]);
	const lastPull = ref<{ at: string, semesterId: string }>();

	async function refresh() {
		await loadMode();
		isian.url = await serverUrl();
		jalur.value = await ambilJalur();
		// Di HP, Google Drive jadi pilihan awal (admin tidak perlu standby).
		if (diAndroid() && !(await db.getSetting("sync_jalur")))
			jalur.value = "drive";
		drive.url = (await db.getSetting("drive_url")) ?? drive.url;
		drive.kode = (await db.getSetting("drive_kode")) ?? drive.kode;
		drive.kirimanUrl = (await db.getSetting("drive_kiriman_url")) ?? "";
		drive.paketDibuat = (await db.getSetting("drive_paket_dibuat")) ?? "";
		drive.relay = !!(await db.getSetting("drive_relay_url"));
		isian.username = (await db.getSetting("guru_username")) ?? isian.username;
		const raw = await db.getSetting("last_pull");
		lastPull.value = raw ? JSON.parse(raw) : undefined;
		if (user.value?.ptk_id && session.value?.semesterId) {
			kelas.value = await kesiapan(user.value.ptk_id, session.value.semesterId);
			fileKirim.value = Object.fromEntries(await Promise.all(kelas.value.map(async k => [k.rombongan_belajar_id, (await db.getSetting(`drive_kirim:${k.rombongan_belajar_id}`)) ?? ""])));
			await loadWali();
			await loadWalas();
			await loadEkskul();
		}
	}

	function kredensialLengkap() {
		if (jalur.value === "drive") {
			if (!isian.password)
				swal.error("Password diperlukan", "Isi password Anda di bagian Koneksi ke Admin. File kiriman ditandatangani dengan password itu.");
			return !!isian.password;
		}
		if (!isian.pin || !isian.password)
			swal.error("PIN dan password diperlukan", "Minta admin membuka Sesi Online dan mengirim PIN-nya.");
		return !!(isian.pin && isian.password);
	}

	// Jalur Drive: langsung terunggah lewat penghubung admin, atau guru mengunggah sendiri.
	function suksesDrive(apa: string, r: { file?: string, folder?: string, terunggah?: boolean, galatUnggah?: string }) {
		if (r.terunggah)
			return swal.success("Terkirim ke Google Drive", `${apa}\n\nKiriman sudah masuk ke folder Drive sekolah. Admin akan memprosesnya; setelah itu Tarik Ulang untuk melihat status terkunci.`);
		if (diAndroid())
			return swal.error("Belum terkirim", `${apa}\n\n${r.galatUnggah ? `Gagal mengunggah ke Drive: ${r.galatUnggah}` : "Admin belum memasang penghubung Drive (Kirim otomatis)."}\n\nDari HP, kiriman hanya bisa lewat penghubung Drive atau Sesi Online. Minta admin memasang penghubung lalu membuat paket ulang, kemudian Tarik Ulang.`);
		const nama = r.file?.split(/[\\/]/).pop() ?? "";
		return swal.success(
			"File kiriman sudah dibuat",
			`${apa}${r.galatUnggah ? `\n\nGagal mengunggah otomatis (${r.galatUnggah}), jadi unggah manual:` : ""}\n\nSeret file "${nama}" (sudah ditandai di folder Downloads) ke folder Kiriman di Google Drive${r.folder ? " yang sudah terbuka di browser" : ""}. Masuk dulu ke akun Google kalau diminta.\n\nAdmin akan memproses kiriman Anda. Setelah itu, Tarik Ulang untuk melihat status terkunci.`
		);
	}

	// ===== Nilai ekskul yang dibina (boleh dikirim ulang) =====
	interface EkskulKirim { id: string, nama: string, anggota: number, dinilai: number, terkirim?: string | null }
	const ekskul = ref<EkskulKirim[]>([]);
	async function loadEkskul() {
		const sem = session.value?.semesterId;
		const rows = await db.query<Omit<EkskulKirim, "terkirim">>(
			`SELECT r.rombongan_belajar_id AS id, r.nama,
				(SELECT COUNT(*) FROM anggota_rombel a WHERE a.rombongan_belajar_id = r.rombongan_belajar_id) AS anggota,
				(SELECT COUNT(*) FROM nilai_ekskul n WHERE n.rombongan_belajar_id = r.rombongan_belajar_id AND n.semester_id = ? AND n.predikat IS NOT NULL) AS dinilai
			FROM rombel r WHERE r.semester_id = ? AND r.jenis_rombel = '51' AND r.ptk_id = ? ORDER BY r.nama`,
			[sem, sem, user.value?.ptk_id]
		);
		ekskul.value = await Promise.all(rows.map(async r => ({ ...r, terkirim: await db.getSetting(`ekskul_terkirim:${r.id}`) })));
	}

	async function doKirimEkskul(x: EkskulKirim) {
		if (!kredensialLengkap())
			return;
		const kurang = x.anggota - x.dinilai;
		if (kurang > 0 && !await swal.confirm(`Nilai ${x.nama} belum lengkap`, `${kurang} siswa belum dinilai. Tetap kirim yang sudah ada? Nanti bisa dikirim ulang.`, "Tetap Kirim"))
			return;
		busy.value = true;
		try {
			const r = await kirimEkskul({ pin: isian.pin, password: isian.password, ekskulId: x.id, semesterId: session.value!.semesterId! });
			await loadEkskul();
			if (r.file)
				await suksesDrive(`Nilai ${r.ekskul} (${r.siswa} siswa).`, r);
			else
				swal.success("Terkirim", `Nilai ${r.ekskul} (${r.siswa} siswa) sudah diterima admin.`);
		}
		catch (e) {
			swal.error("Gagal kirim", pesanError(e));
		}
		finally {
			busy.value = false;
		}
	}

	// ===== Data wali kelas: kehadiran, catatan, kenaikan (boleh dikirim ulang) =====
	interface WalasKelas { id: string, nama: string, siswa: number, hadir: number, catatan: number, terkirim?: string | null }
	const walas = ref<WalasKelas[]>([]);
	async function loadWalas() {
		const sem = session.value?.semesterId;
		walas.value = await Promise.all(waliRombel.value.map(async (r) => {
			const c = await db.first<{ siswa: number, hadir: number, catatan: number }>(
				`SELECT COUNT(*) AS siswa,
					COUNT(CASE WHEN w.sakit IS NOT NULL AND w.izin IS NOT NULL AND w.alpa IS NOT NULL THEN 1 END) AS hadir,
					COUNT(CASE WHEN w.catatan IS NOT NULL THEN 1 END) AS catatan
				FROM anggota_rombel a LEFT JOIN rapor_siswa w ON w.peserta_didik_id = a.peserta_didik_id AND w.semester_id = ?
				WHERE a.rombongan_belajar_id = ?`,
				[sem, r.rombongan_belajar_id]
			);
			return { id: r.rombongan_belajar_id, nama: r.nama, siswa: c?.siswa ?? 0, hadir: c?.hadir ?? 0, catatan: c?.catatan ?? 0, terkirim: await db.getSetting(`walas_terkirim:${r.rombongan_belajar_id}`) };
		}));
	}

	async function doKirimWalas(w: WalasKelas) {
		if (!kredensialLengkap())
			return;
		const kurang = w.siswa - Math.min(w.hadir, w.catatan);
		if (kurang > 0 && !await swal.confirm(`Data ${w.nama} belum lengkap`, `${kurang} siswa belum lengkap kehadiran/catatannya. Tetap kirim yang sudah ada? Nanti bisa dikirim ulang.`, "Tetap Kirim"))
			return;
		busy.value = true;
		try {
			const r = await kirimWalas({ pin: isian.pin, password: isian.password, rombelId: w.id, semesterId: session.value!.semesterId! });
			await loadWalas();
			if (r.file)
				await suksesDrive(`Data wali kelas ${r.rombel} (${r.siswa} siswa).`, r);
			else
				swal.success("Terkirim", `Data wali kelas ${r.rombel} (${r.siswa} siswa) sudah diterima admin.`);
		}
		catch (e) {
			swal.error("Gagal kirim", pesanError(e));
		}
		finally {
			busy.value = false;
		}
	}
	onMounted(refresh);

	const tanpaTp = computed(() => kelas.value.flatMap(k => k.mapel.filter(m => !m.tp && !m.terkunci).map(m => `${m.singkat} ${k.rombel}`)));

	const filePaket = ref<HTMLInputElement>();
	async function pilihFilePaket(e: Event) {
		const el = e.target as HTMLInputElement;
		const file = el.files?.[0];
		el.value = "";
		if (file)
			await doTarik(Array.from(new Uint8Array(await file.arrayBuffer())));
	}

	async function doTarik(bytes?: number[]) {
		const viaDrive = jalur.value === "drive";
		if (viaDrive ? (!(drive.url || bytes) || !isian.username || !isian.password) : (!isian.url || !isian.pin || !isian.username || !isian.password)) {
			swal.error("Belum lengkap", viaDrive ? "Isi link Drive, username, dan password." : "Isi link, PIN, username, dan password.");
			return;
		}
		if (adminLaptop.value) {
			swal.error("Ini laptop admin", "Tarik data hanya untuk laptop guru. Di laptop admin, guru cukup login dan langsung mengisi nilai.");
			return;
		}
		busy.value = true;
		const pertamaKali = !session.value;
		try {
			const r = viaDrive
				? await tarikDrive({ url: drive.url, bytes, kode: drive.kode, username: isian.username, password: isian.password })
				: await tarik({ ...isian });
			if (pertamaKali) {
				const sekolah = await db.first<{ sekolah_id: string }>("SELECT sekolah_id FROM sekolah LIMIT 1");
				await login({ username: isian.username, password: isian.password, sekolahId: sekolah?.sekolah_id ?? null, semesterId: r.semesterId });
			}
			await refresh();
			await swal.success("Data berhasil ditarik", `Selamat datang, ${r.guru.nama}. Sekarang Anda bisa mengisi nilai tanpa internet.${tanpaTp.value.length ? `\n\nBelum ada TP dari admin untuk: ${tanpaTp.value.join(", ")}. Silakan isi TP sendiri dulu.` : ""}`);
			if (pertamaKali)
				await navigateTo("/");
		}
		catch (e) {
			swal.error("Gagal tarik data", pesanError(e));
		}
		finally {
			busy.value = false;
		}
	}

	async function doKirim(k: KelasSiap) {
		if (!kredensialLengkap())
			return;
		const ok = await swal.confirm(
			`Kirim nilai ${k.rombel}?`,
			jalur.value === "drive"
				? `${k.mapel.filter(m => !m.terkunci).map(m => m.singkat).join(", ")} akan dikirim ke Google Drive sekolah. Setelah admin memprosesnya, nilai terkunci. Kalau perlu revisi, minta admin membuka kunci.`
				: `${k.mapel.filter(m => !m.terkunci).map(m => m.singkat).join(", ")} akan dikirim ke admin dan terkunci. Kalau perlu revisi, minta admin membuka kunci.`,
			jalur.value === "drive" ? labelKirimDrive.value : "Kirim"
		);
		if (!ok)
			return;
		busy.value = true;
		try {
			const r = await kirim({ pin: isian.pin, password: isian.password, rombelId: k.rombongan_belajar_id, ptkId: user.value!.ptk_id!, semesterId: session.value!.semesterId! });
			await refresh();
			if (r.file)
				await suksesDrive(`${r.pembelajaran} mapel (${r.nilai} nilai) ${k.rombel}.`, r);
			else
				swal.success("Terkirim", `${r.pembelajaran} mapel (${r.nilai} nilai) ${k.rombel} sudah diterima admin.`);
		}
		catch (e) {
			swal.error("Gagal kirim", pesanError(e));
		}
		finally {
			busy.value = false;
		}
	}

	function status(k: KelasSiap) {
		if (k.terkirim)
			return { label: "Terkirim", color: "success" as const, icon: "lucide:lock" };
		if (k.siap)
			return { label: "Siap dikirim", color: "primary" as const, icon: "lucide:send" };
		return { label: "Belum lengkap", color: "warning" as const, icon: "lucide:circle-dashed" };
	}

	watch(() => isian.url, (v) => {
		// Tempel pesan WA utuh juga boleh: ambil link & PIN-nya.
		const link = v.match(/https?:\/\/\S+/)?.[0];
		const pin = v.match(/PIN\D{0,5}(\d{6})/i)?.[1];
		if (link && link !== v) {
			isian.url = link.replace(/[.,]$/, "");
			if (pin)
				isian.pin = pin;
		}
	});
</script>

<template>
	<!-- Belum login: kartu tarik data pertama kali -->
	<NuxtLayout v-if="!session" name="auth">
		<UCard class="w-full max-w-sm" :ui="{ body: 'sm:p-6' }">
			<div v-if="adminLaptop" class="flex flex-col items-center gap-3 text-center">
				<UIcon name="lucide:server" class="size-10 text-primary" />
				<h1 class="text-xl font-bold">
					Ini laptop admin
				</h1>
				<p class="text-sm text-muted">
					Tarik data hanya untuk <b>laptop guru</b>. Di laptop admin, guru cukup login dan langsung mengisi nilai, karena datanya sudah ada di sini.
				</p>
				<p class="text-sm text-muted">
					Untuk melayani laptop guru, buka menu <b>Sesi Online</b> sebagai admin.
				</p>
				<UButton to="/login" variant="soft" icon="lucide:arrow-left">
					Kembali ke halaman masuk
				</UButton>
			</div>
			<form v-else class="flex flex-col gap-4" @submit.prevent="doTarik()">
				<div class="flex flex-col items-center gap-1 text-center">
					<UIcon :name="hp ? 'lucide:smartphone' : 'lucide:laptop'" class="size-10 text-primary" />
					<h1 class="text-xl font-bold">
						{{ hp ? "HP Guru" : "Laptop Guru" }}
					</h1>
					<p class="text-sm text-muted">
						Tarik data kelas dari admin. Setelah itu nilai bisa diisi tanpa internet.
					</p>
				</div>
				<UTabs
					v-model="jalur"
					:items="pilihJalur"
					:content="false"
					size="sm"
					class="w-full" />
				<template v-if="jalur === 'langsung'">
					<UFormField label="Link dari admin" help="Boleh tempel pesan WA dari admin utuh">
						<UInput v-model="isian.url" icon="lucide:link" placeholder="contoh: abcd.trycloudflare.com" />
					</UFormField>
					<UFormField label="PIN sesi">
						<UInput
							v-model="isian.pin"
							icon="lucide:hash"
							placeholder="6 angka"
							inputmode="numeric" />
					</UFormField>
				</template>
				<template v-else>
					<UFormField label="Link Google Drive dari admin" help="Link folder NILAPOR dari admin">
						<UInput v-model="drive.url" icon="lucide:link" placeholder="drive.google.com/…" />
					</UFormField>
					<UFormField label="Kode Paket" help="Kosongkan kalau admin tidak memberi kode">
						<UInput v-model="drive.kode" icon="lucide:key-round" placeholder="(opsional)" />
					</UFormField>
				</template>
				<UFormField label="Username">
					<UInput v-model="isian.username" icon="lucide:user" placeholder="NIP / username guru" />
				</UFormField>
				<UFormField label="Password">
					<UInput v-model="isian.password" icon="lucide:lock" type="password" />
				</UFormField>
				<UButton
					type="submit"
					block
					size="lg"
					variant="solid"
					icon="lucide:download"
					:loading="busy">
					Tarik Data
				</UButton>
				<template v-if="jalur === 'drive'">
					<UButton
						variant="link"
						size="xs"
						icon="lucide:file-up"
						class="self-center"
						:disabled="busy"
						@click="filePaket?.click()">
						Sudah punya file paketnya? Pilih file
					</UButton>
					<input
						ref="filePaket"
						type="file"
						accept=".nilapor"
						class="hidden"
						aria-label="Pilih file paket NILAPOR"
						@change="pilihFilePaket">
				</template>
				<NuxtLink to="/login" class="text-center text-xs text-muted hover:text-default">
					Kembali ke halaman masuk
				</NuxtLink>
			</form>
		</UCard>
	</NuxtLayout>

	<!-- Sudah login (mode guru): tarik ulang, cek TP, kirim nilai -->
	<NuxtLayout v-else name="default">
		<ErPage id="sinkron" title="Sinkron ke Admin">
			<template #right>
				<span v-if="lastPull" class="text-xs text-muted">Terakhir tarik: {{ lastPull.at }}</span>
			</template>

			<div class="space-y-6">
				<PanelCard
					title="Koneksi ke Admin"
					icon="lucide:link"
					:description="jalur === 'drive' ? 'Lewat Google Drive: tarik paket dari admin, kirim nilai berupa file yang diunggah ke folder Kiriman' : 'Minta admin membuka Sesi Online, lalu masukkan PIN yang dikirim admin'">
					<template #actions>
						<UTabs
							v-model="jalur"
							:items="pilihJalur"
							:content="false"
							size="xs" />
					</template>
					<div v-if="jalur === 'drive'" class="space-y-3">
						<div class="grid gap-3 md:grid-cols-[1fr_200px_200px_auto] md:items-end">
							<UFormField label="Link Drive">
								<UInput v-model="drive.url" icon="lucide:link" placeholder="drive.google.com/…" />
							</UFormField>
							<UFormField label="Kode Paket (opsional)">
								<UInput v-model="drive.kode" icon="lucide:key-round" />
							</UFormField>
							<UFormField label="Password Anda">
								<UInput v-model="isian.password" icon="lucide:lock" type="password" />
							</UFormField>
							<UButton
								icon="lucide:download"
								variant="soft"
								:loading="busy"
								@click="doTarik()">
								Tarik Ulang
							</UButton>
						</div>
						<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
							<span v-if="drive.paketDibuat">Paket admin dibuat {{ drive.paketDibuat }}</span>
							<UButton
								v-if="drive.kirimanUrl"
								variant="link"
								size="xs"
								icon="lucide:folder-up"
								@click="invoke('drive_buka_folder', { url: drive.kirimanUrl }).catch(e => swal.error('Gagal membuka folder', pesanError(e)))">
								Buka folder Kiriman di Drive
							</UButton>
							<UButton
								variant="link"
								size="xs"
								icon="lucide:file-up"
								:disabled="busy"
								@click="filePaket?.click()">
								Tarik dari file paket
							</UButton>
							<input
								ref="filePaket"
								type="file"
								accept=".nilapor"
								class="hidden"
								aria-label="Pilih file paket NILAPOR"
								@change="pilihFilePaket">
						</div>
					</div>
					<div v-else class="grid gap-3 md:grid-cols-[1fr_140px_200px_auto] md:items-end">
						<UFormField label="Link">
							<UInput v-model="isian.url" icon="lucide:link" placeholder="contoh: abcd.trycloudflare.com" />
						</UFormField>
						<UFormField label="PIN sesi">
							<UInput v-model="isian.pin" icon="lucide:hash" inputmode="numeric" />
						</UFormField>
						<UFormField label="Password Anda">
							<UInput v-model="isian.password" icon="lucide:lock" type="password" />
						</UFormField>
						<UButton
							icon="lucide:download"
							variant="soft"
							:loading="busy"
							@click="doTarik()">
							Tarik Ulang
						</UButton>
					</div>
				</PanelCard>

				<UAlert
					v-if="tanpaTp.length"
					color="warning"
					variant="subtle"
					icon="lucide:list-plus"
					title="Belum ada TP dari admin"
					:description="`${tanpaTp.join(', ')}. Isi TP sendiri dulu, TP Anda ikut terkirim ke admin bersama nilai.`"
					:actions="[{ label: 'Isi TP', to: '/tujuan-pembelajaran', icon: 'lucide:arrow-right' }]"
				/>

				<PanelCard
					v-for="w in walas"
					:key="w.id"
					:title="`Data Wali Kelas ${w.nama}`"
					icon="lucide:clipboard-check"
					description="Kehadiran, catatan wali kelas, kenaikan, dan kokurikuler. Boleh dikirim ulang setiap ada perubahan."
				>
					<template #actions>
						<UBadge
							v-if="w.terkirim"
							color="success"
							variant="subtle"
							icon="lucide:check">
							{{ jalur === "drive" ? "File dibuat" : "Terkirim" }} {{ w.terkirim }}
						</UBadge>
					</template>
					<div class="flex flex-wrap items-center gap-3">
						<UBadge :color="w.hadir >= w.siswa ? 'success' : 'warning'" variant="subtle" class="tabular-nums">
							Kehadiran {{ w.hadir }}/{{ w.siswa }}
						</UBadge>
						<UBadge :color="w.catatan >= w.siswa ? 'success' : 'warning'" variant="subtle" class="tabular-nums">
							Catatan {{ w.catatan }}/{{ w.siswa }}
						</UBadge>
						<UButton
							to="/walas"
							variant="link"
							size="sm"
							icon="lucide:pencil">
							Isi di Kelas Saya
						</UButton>
						<UButton
							class="ms-auto"
							icon="lucide:send"
							variant="solid"
							:loading="busy"
							@click="doKirimWalas(w)">
							{{ jalur === "drive" ? labelKirimDrive : `Kirim Data ${w.nama}` }}
						</UButton>
					</div>
				</PanelCard>

				<PanelCard
					v-for="x in ekskul"
					:key="x.id"
					:title="`Nilai Ekskul ${x.nama}`"
					icon="lucide:trophy"
					description="Predikat dan keterangan ekskul. Boleh dikirim ulang setiap ada perubahan."
				>
					<template #actions>
						<UBadge
							v-if="x.terkirim"
							color="success"
							variant="subtle"
							icon="lucide:check">
							{{ jalur === "drive" ? "File dibuat" : "Terkirim" }} {{ x.terkirim }}
						</UBadge>
					</template>
					<div class="flex flex-wrap items-center gap-3">
						<UBadge :color="x.dinilai >= x.anggota ? 'success' : 'warning'" variant="subtle" class="tabular-nums">
							Dinilai {{ x.dinilai }}/{{ x.anggota }}
						</UBadge>
						<UButton
							to="/guru/ekskul"
							variant="link"
							size="sm"
							icon="lucide:pencil">
							Isi Nilai Ekskul
						</UButton>
						<UButton
							class="ms-auto"
							icon="lucide:send"
							variant="solid"
							:loading="busy"
							@click="doKirimEkskul(x)">
							{{ jalur === "drive" ? labelKirimDrive : `Kirim ${x.nama}` }}
						</UButton>
					</div>
				</PanelCard>

				<div class="grid gap-4 xl:grid-cols-2">
					<PanelCard
						v-for="k in kelas"
						:key="k.rombongan_belajar_id"
						:title="k.rombel"
						icon="lucide:layers">
						<template #actions>
							<UBadge :color="status(k).color" variant="subtle" :icon="status(k).icon">
								{{ status(k).label }}
							</UBadge>
						</template>
						<ul class="divide-y divide-default">
							<li v-for="m in k.mapel" :key="m.id" class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm sm:flex-nowrap">
								<UIcon
									:name="m.terkunci ? 'lucide:lock' : m.lengkap >= m.siswa ? 'lucide:circle-check' : 'lucide:circle-dashed'"
									class="size-4 shrink-0"
									:class="m.terkunci || m.lengkap >= m.siswa ? 'text-success' : 'text-warning'"
								/>
								<span class="flex-1 font-medium sm:w-28 sm:flex-none sm:shrink-0">{{ m.singkat }}</span>
								<UProgress :model-value="m.siswa ? m.lengkap / m.siswa * 100 : 0" size="sm" class="order-last basis-full sm:order-none sm:basis-auto sm:flex-1" />
								<span class="shrink-0 text-right text-xs text-muted sm:w-36">
									<template v-if="m.terkunci">Terkirim {{ m.dikirim_at }}</template>
									<template v-else>{{ m.lengkap }}/{{ m.siswa }} lengkap{{ m.tp ? "" : " · tanpa TP" }}</template>
								</span>
							</li>
						</ul>
						<div class="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
							<p class="text-xs text-muted">
								Lengkap = nilai + minimal 1 TP tercapai (✓) dan 1 TP perlu bantuan (!) untuk setiap siswa.
								<template v-if="jalur === 'drive' && fileKirim[k.rombongan_belajar_id] && !k.terkirim">
									<br><span class="text-info">File kiriman dibuat {{ fileKirim[k.rombongan_belajar_id] }}, menunggu diproses admin.</span>
								</template>
							</p>
							<UButton
								icon="lucide:send"
								variant="solid"
								:disabled="!k.siap"
								:loading="busy"
								@click="doKirim(k)"
							>
								{{ jalur === "drive" ? labelKirimDrive : `Kirim ${k.rombel}` }}
							</UButton>
						</div>
					</PanelCard>
				</div>
			</div>
		</ErPage>
	</NuxtLayout>
</template>
