<script setup lang="ts">
	import type { FileKelas, Pilihan } from "~/utils/pindahKelas";
	import { invoke } from "~/utils/jembatan";
	import { bacaFileKelas, eksporKelas, siapkanImpor } from "~/utils/pindahKelas";

	// Pindah data satu kelas antar laptop admin: ekspor di laptop wali kelas, impor di laptop operator.

	const db = useDb();
	const swal = useSwal();
	const toast = useToast();
	const { session } = useAuth();

	const kelasItems = ref<{ value: string, label: string }[]>([]);
	const rombelId = ref<string>();
	const mengekspor = ref(false);
	onMounted(async () => {
		const sem = session.value?.semesterId;
		if (!sem)
			return;
		kelasItems.value = await db.query<{ value: string, label: string }>(
			"SELECT rombongan_belajar_id AS value, nama AS label FROM rombel WHERE semester_id = ? AND jenis_rombel = '1' ORDER BY tingkat, nama",
			[sem]
		);
		rombelId.value = kelasItems.value[0]?.value;
	});

	async function ekspor() {
		const sem = session.value?.semesterId;
		if (!sem || !rombelId.value)
			return;
		mengekspor.value = true;
		try {
			const d = await eksporKelas(db.query, sem, rombelId.value, new Date().toLocaleString("sv-SE"));
			const nama = `Data ${d.kelas.nama} ${semesterLabel(sem).replace("/", "-")}.json`;
			const path = await invoke<string>("save_to_downloads", { fileName: nama, bytes: Array.from(new TextEncoder().encode(JSON.stringify(d))) });
			swal.success("Data kelas tersimpan", `${d.siswa.length} siswa, ${d.mapel.length} mapel bernilai.\n\nFile: ${path}\n\nSalin file ini ke laptop operator (flashdisk/WA), lalu buka Backup & Restore → Impor Data Kelas di sana.`);
		}
		catch (e) {
			swal.error("Ekspor gagal", pesanError(e));
		}
		finally {
			mengekspor.value = false;
		}
	}

	// ===== Impor =====
	const fileInput = ref<HTMLInputElement>();
	const data = shallowRef<FileKelas>();
	const imp = shallowRef<Awaited<ReturnType<typeof siapkanImpor>>>();
	const pilih = reactive<Pilihan>({ mapel: {}, walas: true, ekskul: true, kokurikuler: true });
	const memeriksa = ref(false);
	const menerapkan = ref(false);
	const rencana = computed(() => imp.value?.rencana({ ...pilih.mapel }));
	const pilihanMapel = computed(() => [
		{ value: 0, label: "Jangan impor" },
		...(rencana.value?.pilihanMapel.map(p => ({ value: p.value, label: p.guruLain ? `${p.label} (diajar guru lain)` : p.label })) ?? [])
	]);

	async function siapkan(d: FileKelas) {
		imp.value = await siapkanImpor(db.query, d);
		data.value = d;
		pilih.mapel = Object.fromEntries(imp.value.rencana().mapel.map(m => [m.kode, m.target]));
	}

	async function pilihFile(e: Event) {
		const el = e.target as HTMLInputElement;
		const file = el.files?.[0];
		el.value = "";
		if (!file)
			return;
		memeriksa.value = true;
		try {
			await siapkan(bacaFileKelas(await file.text()));
		}
		catch (err) {
			batal();
			swal.error("File tidak bisa diimpor", pesanError(err));
		}
		finally {
			memeriksa.value = false;
		}
	}

	function batal() {
		data.value = undefined;
		imp.value = undefined;
	}

	const jumlahUbah = computed(() => {
		const r = rencana.value;
		if (!r)
			return 0;
		return r.mapel.filter(m => m.target).reduce((n, m) => n + m.baru + m.ubah, 0)
			+ (pilih.walas ? r.walas.baru + r.walas.ubah : 0)
			+ (pilih.ekskul ? r.ekskul.baru + r.ekskul.ubah : 0)
			+ (pilih.kokurikuler ? r.kokurikuler.baru + r.kokurikuler.ubah : 0);
	});

	async function terapkan() {
		if (!imp.value || !data.value || !rencana.value)
			return;
		const ok = await swal.confirm(
			`Impor data ${rencana.value.kelas}?`,
			`${jumlahUbah.value} isian di laptop ini akan ditambah atau diganti dengan isi file. Data sekarang dibackup otomatis dulu, jadi bisa dikembalikan lewat Restore.`,
			"Impor"
		);
		if (!ok)
			return;
		menerapkan.value = true;
		try {
			const cadangan = await invoke<string>("db_backup");
			await db.batch(imp.value.perintah({ ...pilih, mapel: { ...pilih.mapel } }));
			toast.add({ title: `Data ${rencana.value.kelas} masuk`, description: `Backup sebelum impor: ${cadangan}`, color: "success", icon: "lucide:circle-check" });
			await siapkan(data.value);
		}
		catch (e) {
			swal.error("Impor gagal", `${pesanError(e)}\n\nData di laptop ini tidak berubah.`);
		}
		finally {
			menerapkan.value = false;
		}
	}

	const ringkas = (h: { baru: number, ubah: number, sama: number }) =>
		[h.baru && `${h.baru} baru`, h.ubah && `${h.ubah} berubah`, h.sama && `${h.sama} sama`].filter(Boolean).join(", ") || "kosong";
</script>

<template>
	<PanelCard
		title="Pindah Data Kelas"
		icon="lucide:arrow-right-left"
		description="Untuk wali kelas yang mengisi rapor di laptopnya sendiri: ekspor data satu kelas di sini, lalu impor di laptop operator. Kelas lain tidak tersentuh."
		class="lg:col-span-2">
		<div class="grid gap-6 lg:grid-cols-2">
			<div class="flex flex-col gap-3 text-sm">
				<p class="font-medium">
					1. Ekspor (di laptop yang berisi data)
				</p>
				<p class="text-muted">
					Berisi nilai dan TP tiap mapel, kehadiran, catatan wali kelas, kenaikan, kokurikuler, dan nilai ekskul siswa kelas itu.
				</p>
				<div class="flex flex-wrap gap-2">
					<USelect
						v-model="rombelId"
						:items="kelasItems"
						icon="lucide:layers"
						class="w-48"
						aria-label="Kelas yang diekspor" />
					<UButton
						icon="lucide:file-down"
						:loading="mengekspor"
						:disabled="!rombelId"
						@click="ekspor">
						Ekspor Data Kelas
					</UButton>
				</div>
			</div>

			<div class="flex flex-col gap-3 text-sm">
				<p class="font-medium">
					2. Impor (di laptop operator)
				</p>
				<p class="text-muted">
					File diperiksa dulu. Data baru berubah setelah Anda menekan Impor, dan sebelumnya dibackup otomatis.
				</p>
				<input
					ref="fileInput"
					type="file"
					accept=".json"
					class="hidden"
					aria-label="Pilih file data kelas"
					@change="pilihFile">
				<UButton
					color="neutral"
					variant="outline"
					icon="lucide:file-up"
					class="self-start"
					:loading="memeriksa"
					@click="fileInput?.click()">
					Pilih File Data Kelas…
				</UButton>
			</div>
		</div>

		<div v-if="rencana && data" class="mt-6 space-y-4 border-t border-default pt-4 text-sm">
			<UAlert
				color="info"
				variant="subtle"
				icon="lucide:file-check"
				:title="`${rencana.kelas} · ${semesterLabel(data.semester_id)} · dibuat ${data.dibuat}`"
				:description="rencana.lewatSiswa ? `${rencana.lewatSiswa} siswa di file tidak ada di kelas ini di laptop ini, jadi dilewati.` : `${data.siswa.length} siswa cocok semua.`" />

			<div>
				<p class="mb-2 font-medium">
					Nilai mapel
				</p>
				<ul class="divide-y divide-default rounded-md border border-default">
					<li v-for="m in rencana.mapel" :key="m.kode" class="flex flex-wrap items-center gap-3 px-3 py-2">
						<span class="w-32 font-medium">{{ m.label }}</span>
						<UIcon name="lucide:arrow-right" class="size-4 text-muted" />
						<USelect
							:model-value="pilih.mapel[m.kode] ?? 0"
							:items="pilihanMapel"
							class="w-56"
							:aria-label="`Masukkan nilai ${m.label} ke mapel`"
							@update:model-value="pilih.mapel[m.kode] = Number($event) || null" />
						<span v-if="m.target" :class="m.ubah ? 'text-warning' : 'text-muted'">
							{{ ringkas(m) }}{{ m.tpBaru ? ` · ${m.tpBaru} TP ditambahkan` : "" }}
						</span>
						<span v-else class="text-muted">dilewati</span>
					</li>
				</ul>
				<p class="mt-1 text-xs text-muted">
					"Berubah" = nilai di laptop ini akan diganti isi file. Mapel yang diajar guru lain (mis. PAI, PJOK) bawaannya tidak diimpor.
				</p>
			</div>

			<div class="grid gap-2 sm:grid-cols-3">
				<USwitch v-model="pilih.walas" label="Data wali kelas" :description="ringkas(rencana.walas)" />
				<USwitch v-model="pilih.ekskul" label="Nilai ekskul" :description="`${ringkas(rencana.ekskul)}${rencana.ekskul.lewat ? `, ${rencana.ekskul.lewat} ekskul tidak ada di sini` : ''}`" />
				<USwitch v-model="pilih.kokurikuler" label="Kokurikuler" :description="`${ringkas(rencana.kokurikuler)}${rencana.kokurikuler.kegiatanBaru ? `, ${rencana.kokurikuler.kegiatanBaru} kegiatan ditambahkan` : ''}`" />
			</div>

			<div class="flex flex-wrap gap-2">
				<UButton
					icon="lucide:download"
					:loading="menerapkan"
					:disabled="!jumlahUbah"
					@click="terapkan">
					{{ jumlahUbah ? `Impor ${jumlahUbah} isian` : "Semua sudah sama" }}
				</UButton>
				<UButton color="neutral" variant="ghost" @click="batal">
					Tutup
				</UButton>
			</div>
		</div>
	</PanelCard>
</template>
