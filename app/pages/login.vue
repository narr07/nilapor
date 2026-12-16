<script setup lang="ts">
	import { invoke, isTauri } from "~/utils/jembatan";

	definePageMeta({ layout: "auth" });

	const { login, masukBrowser, session, logout } = useAuth();
	const route = useRoute();
	const db = useDb();
	const toast = useToast();
	const appConfig = useAppConfig();

	const form = reactive({
		username: "",
		password: "",
		sekolahId: undefined as string | undefined,
		semesterId: undefined as string | undefined
	});
	const showPass = ref(false);
	const loading = ref(false);
	const showReset = ref(false);

	// Lupa password: username + nama lengkap + email harus sama dengan data akun.
	const reset = reactive({ username: "", nama: "", email: "", password: "", ulang: "", proses: false, galat: "" });
	async function kirimReset() {
		reset.galat = "";
		if (!reset.username || !reset.nama || !reset.email || !reset.password) {
			reset.galat = "Semua kolom wajib diisi.";
			return;
		}
		if (reset.password !== reset.ulang) {
			reset.galat = "Ulangi password baru tidak sama.";
			return;
		}
		reset.proses = true;
		try {
			await invoke("auth_reset_password", { username: reset.username, nama: reset.nama, email: reset.email, password: reset.password });
			showReset.value = false;
			form.username = reset.username;
			form.password = "";
			Object.assign(reset, { nama: "", email: "", password: "", ulang: "" });
			toast.add({ title: "Password berhasil diganti", description: "Silakan masuk dengan password baru.", color: "success" });
		}
		catch (e) {
			reset.galat = pesanError(e);
		}
		finally {
			reset.proses = false;
		}
	}
	const sekolahList = ref<{ label: string, value: string }[]>([]);
	const semesterList = ref<{ label: string, value: string }[]>([]);
	const inTauri = isTauri();
	// Lewat browser: PIN sesi dari admin (boleh sudah ada di link, ?pin=123456).
	const pin = ref(typeof route.query.pin === "string" ? route.query.pin : "");
	const sekolahBrowser = ref("");
	const { load: loadMode, isGuruMode, adminLaptop } = useAppMode();

	onMounted(async () => {
		if (session.value)
			return navigateTo("/");
		if (!inTauri) {
			// Nama sekolah dari laptop admin (tanpa login), supaya guru yakin link-nya benar.
			fetch("/api/info").then(r => r.json()).then((i) => {
				sekolahBrowser.value = i?.sekolah ?? "";
			}).catch(() => {});
			return;
		}
		await loadMode();
		const [sekolah, semester] = await Promise.all([
			db.query<{ sekolah_id: string, nama: string }>("SELECT sekolah_id, nama FROM sekolah ORDER BY nama"),
			db.query<{ semester_id: string }>("SELECT semester_id FROM semester ORDER BY semester_id DESC")
		]);
		sekolahList.value = sekolah.map(s => ({ label: s.nama, value: s.sekolah_id }));
		semesterList.value = semester.map(s => ({ label: semesterLabel(s.semester_id), value: s.semester_id }));
		form.sekolahId = sekolahList.value[0]?.value;
		// Bawaan: semester berjalan kalau sudah ditarik, kalau tidak semester terbaru.
		const cur = currentSemesterId();
		form.semesterId = semesterList.value.find(s => s.value === cur)?.value ?? semesterList.value[0]?.value;
		// HP guru yang belum pernah tarik data langsung ke halaman Tarik Data.
		if (diAndroid() && !sekolahList.value.length)
			await navigateTo("/sinkron");
	});

	async function submitBrowser() {
		if (!form.username || !form.password || !pin.value.trim()) {
			toast.add({ title: "Username, password, dan PIN sesi wajib diisi", color: "warning" });
			return;
		}
		loading.value = true;
		try {
			const u = await masukBrowser({ pin: pin.value, username: form.username, password: form.password });
			toast.add({ title: "Sukses", description: `Selamat datang, ${u.nama}. Isian Anda langsung tersimpan ke admin.`, color: "success", icon: "lucide:circle-check" });
			await navigateTo("/");
		}
		catch (e) {
			toast.add({ title: "Gagal masuk", description: pesanError(e), color: "error" });
		}
		finally {
			loading.value = false;
		}
	}

	async function submit() {
		if (!inTauri)
			return submitBrowser();
		if (!form.username || !form.password) {
			toast.add({ title: "Username dan password wajib diisi", color: "warning" });
			return;
		}
		loading.value = true;
		try {
			const u = await login({ ...form, sekolahId: form.sekolahId ?? null, semesterId: form.semesterId ?? null });
			// Laptop guru hanya untuk guru; data admin tidak ada di sini.
			if (isGuruMode.value && u.level !== "guru") {
				await logout();
				toast.add({ title: diAndroid() ? "Ini aplikasi HP guru" : "Ini laptop guru", description: "Akun admin/siswa hanya bisa dipakai di laptop admin.", color: "warning" });
				return;
			}
			// Guru & siswa butuh sekolah + semester (data mereka per semester). Admin boleh masuk
			// tanpa keduanya, karena justru admin yang menarik data pertama kali.
			if (u.level !== "admin" && (!form.sekolahId || !form.semesterId)) {
				await logout();
				toast.add({ title: "Belum ada data sekolah/semester", description: "Minta administrator mengambil data Dapodik dulu.", color: "warning" });
				return;
			}
			toast.add({ title: "Sukses", description: `Selamat datang, ${u.nama}`, color: "success", icon: "lucide:circle-check" });
			await navigateTo("/");
		}
		catch (e) {
			toast.add({ title: "Gagal masuk", description: pesanError(e), color: "error" });
		}
		finally {
			loading.value = false;
		}
	}
</script>

<template>
	<UCard class="w-full max-w-sm" :ui="{ body: 'sm:p-6' }">
		<form class="flex flex-col gap-4" @submit.prevent="submit">
			<div class="flex flex-col items-center gap-1 text-center">
				<SvgoLogo filled :font-controlled="false" class="size-10" />
				<h1 class="text-xl font-bold">
					NILAPOR
				</h1>
				<p class="text-sm text-muted">
					{{ inTauri ? "Masuk untuk mengelola nilai dan rapor" : "Masuk guru untuk mengisi nilai" }}
				</p>
				<p v-if="!inTauri && sekolahBrowser" class="text-sm font-medium">
					{{ sekolahBrowser }}
				</p>
			</div>

			<UAlert
				v-if="!inTauri"
				color="info"
				variant="subtle"
				icon="lucide:globe"
				description="Isian nilai langsung tersimpan ke laptop admin. Biarkan laptop admin menyala dan Sesi Online terbuka selama mengisi."
			/>

			<UFormField label="Username">
				<UInput
					v-model="form.username"
					icon="lucide:user"
					placeholder="NIP / NISN / username"
					autofocus />
			</UFormField>
			<UFormField label="Password">
				<UInput
					v-model="form.password"
					icon="lucide:lock"
					:type="showPass ? 'text' : 'password'"
					placeholder="Kata sandi">
					<template #trailing>
						<UButton
							color="neutral"
							variant="link"
							size="sm"
							:icon="showPass ? 'lucide:eye-off' : 'lucide:eye'"
							:aria-label="showPass ? 'Sembunyikan password' : 'Tampilkan password'"
							@click="showPass = !showPass"
						/>
					</template>
				</UInput>
			</UFormField>
			<UFormField v-if="!inTauri" label="PIN Sesi" help="6 angka dari admin (tertera di halaman Sesi Online).">
				<UInput
					v-model="pin"
					icon="lucide:key-round"
					inputmode="numeric"
					autocomplete="off"
					placeholder="123456"
					class="w-full" />
			</UFormField>
			<!-- Satu sekolah = tidak perlu dipilih (hampir selalu begitu di aplikasi desktop). -->
			<UFormField v-if="inTauri && sekolahList.length !== 1" label="Sekolah">
				<USelect
					v-model="form.sekolahId"
					:items="sekolahList"
					placeholder="Belum ada sekolah"
					class="w-full" />
			</UFormField>
			<UFormField v-if="inTauri" label="Semester">
				<USelect
					v-model="form.semesterId"
					:items="semesterList"
					placeholder="Belum ada semester"
					class="w-full" />
			</UFormField>

			<UButton
				type="submit"
				block
				size="lg"
				variant="solid"
				icon="lucide:log-in"
				:loading="loading"
			>
				Masuk
			</UButton>

			<div v-if="inTauri" class="flex items-center justify-between">
				<UButton
					variant="link"
					color="neutral"
					size="xs"
					class="px-0"
					@click="showReset = true">
					Lupa password?
				</UButton>
				<UButton
					v-if="!adminLaptop"
					to="/sinkron"
					variant="link"
					size="xs"
					class="px-0"
					icon="lucide:download">
					{{ isGuruMode ? "Tarik data dari admin" : "Laptop guru? Tarik data" }}
				</UButton>
			</div>

			<p class="border-t border-default pt-3 text-center text-xs text-dimmed">
				{{ appConfig.app.name }} v{{ appConfig.app.version }} · Nilai &amp; Rapor SD
			</p>
		</form>

		<UModal v-model:open="showReset" title="Lupa Password" description="Isi persis sama dengan data akun Anda (email diisi di menu Profil).">
			<template #body>
				<form id="form-reset" class="space-y-3" @submit.prevent="kirimReset">
					<UFormField label="Username">
						<UInput v-model="reset.username" icon="lucide:user" class="w-full" />
					</UFormField>
					<UFormField label="Nama lengkap">
						<UInput v-model="reset.nama" class="w-full" />
					</UFormField>
					<UFormField label="Email">
						<UInput
							v-model="reset.email"
							type="email"
							icon="lucide:mail"
							class="w-full" />
					</UFormField>
					<div class="grid grid-cols-2 gap-3">
						<UFormField label="Password baru">
							<UInput v-model="reset.password" type="password" class="w-full" />
						</UFormField>
						<UFormField label="Ulangi">
							<UInput v-model="reset.ulang" type="password" class="w-full" />
						</UFormField>
					</div>
					<UAlert
						v-if="reset.galat"
						color="error"
						variant="subtle"
						icon="lucide:circle-x"
						:description="reset.galat" />
					<details class="text-xs text-muted">
						<summary class="cursor-pointer">
							Semua admin lupa password dan tidak punya email?
						</summary>
						<p class="mt-1">
							Di laptop admin, tutup aplikasi, buat file kosong bernama <code>RESET-ADMIN.txt</code> di folder data aplikasi
							(<code>%APPDATA%\com.narr07.nilapor</code>), lalu buka aplikasi lagi. Akun <code>administrator</code> kembali ke
							password bawaan <code>administrator</code>. Segera ganti setelah masuk.
						</p>
					</details>
				</form>
			</template>
			<template #footer>
				<div class="flex w-full justify-end gap-2">
					<UButton variant="ghost" color="neutral" @click="showReset = false">
						Batal
					</UButton>
					<UButton
						type="submit"
						form="form-reset"
						icon="lucide:key-round"
						:loading="reset.proses">
						Ganti Password
					</UButton>
				</div>
			</template>
		</UModal>
	</UCard>
</template>
