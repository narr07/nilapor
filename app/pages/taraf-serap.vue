<script setup lang="ts">
	import type { SerapInfo, SerapKelas, SerapMapel } from "~/utils/tarafSerap";
	import { bisaPdf, invoke, simpanPdf } from "~/utils/jembatan";
	import { buildTarafSerap, dayaSerap, nilaiDipakai, TARGET } from "~/utils/tarafSerap";

	// Laporan Pencapaian Target Kurikulum dan Daya Serap. Rata-rata tiap mapel otomatis dari nilai rapor;
	// admin boleh mengisi nilai manual (mis. dari UAS/UKK). Manual kosong = kembali ke otomatis.
	const db = useDb();
	const toast = useToast();
	const { session } = useAuth();
	const { penanda } = useRapor();

	const kelas = ref<SerapKelas[]>([]);
	const asli = ref("");
	const rombelId = ref<string>();
	const tab = ref("kelas");
	const tabs = [
		{ value: "kelas", label: "Per Kelas", icon: "lucide:layers" },
		{ value: "rekap", label: "Rekap", icon: "lucide:table" }
	];
	const loading = ref(true);
	const menyimpan = ref(false);
	const mengunduh = ref(false);
	const wali = new Map<string, string | null>();

	const isian = () => JSON.stringify(kelas.value.map(k => k.mapel.map(m => [m.manual, m.keterangan.trim()])));
	const berubah = computed(() => !loading.value && isian() !== asli.value);
	const kini = computed(() => kelas.value.find(k => k.rombelId === rombelId.value));
	const kelasItems = computed(() => kelas.value.map(k => ({ value: k.rombelId, label: k.nama })));

	async function load() {
		const sem = session.value?.semesterId;
		loading.value = true;
		try {
			const rows = sem
				? await db.query<{ rombel: string, kelas: string, ptk_id: string | null, kode: string, mapel: string, singkat: string, otomatis: number | null, manual: number | null, keterangan: string | null }>(
					`SELECT r.rombongan_belajar_id AS rombel, r.nama AS kelas, r.ptk_id, m.kode, m.nama AS mapel, COALESCE(NULLIF(m.singkat, ''), m.nama) AS singkat,
						(SELECT ROUND(AVG(n.nilai), 2) FROM nilai_rapor n WHERE n.pembelajaran_rapor_id = pr.id AND n.nilai IS NOT NULL) AS otomatis,
						t.nilai AS manual, t.keterangan
					FROM pembelajaran_rapor pr
					JOIN rombel r ON r.rombongan_belajar_id = pr.rombongan_belajar_id
					JOIN mapel_rapor m ON m.kode = pr.kode_mapel
					LEFT JOIN taraf_serap t ON t.semester_id = pr.semester_id AND t.rombongan_belajar_id = pr.rombongan_belajar_id AND t.kode_mapel = pr.kode_mapel
					WHERE pr.semester_id = ? AND r.jenis_rombel = '1'
					ORDER BY CAST(r.tingkat AS INTEGER), r.nama, m.urutan`,
					[sem]
				)
				: [];
			const per = new Map<string, SerapKelas>();
			wali.clear();
			for (const r of rows) {
				if (!per.has(r.rombel)) {
					per.set(r.rombel, { rombelId: r.rombel, nama: r.kelas, wali: null, mapel: [] });
					wali.set(r.rombel, r.ptk_id);
				}
				per.get(r.rombel)!.mapel.push({ kode: r.kode, mapel: r.mapel, singkat: r.singkat, otomatis: r.otomatis, manual: r.manual, keterangan: r.keterangan ?? "" });
			}
			kelas.value = [...per.values()];
			asli.value = isian();
			if (!per.has(rombelId.value ?? ""))
				rombelId.value = kelas.value[0]?.rombelId;
		}
		catch (e) {
			toast.add({ title: "Gagal memuat taraf serap", description: pesanError(e), color: "error" });
		}
		finally {
			loading.value = false;
		}
	}
	watch(() => session.value?.semesterId, load, { immediate: true });

	async function simpan() {
		const sem = session.value?.semesterId;
		if (!sem)
			return;
		menyimpan.value = true;
		try {
			await db.batch(kelas.value.flatMap(k => k.mapel.map((m) => {
				const kunci = [sem, k.rombelId, m.kode];
				return m.manual === null && !m.keterangan.trim()
					? { sql: "DELETE FROM taraf_serap WHERE semester_id = ? AND rombongan_belajar_id = ? AND kode_mapel = ?", params: kunci }
					: { sql: "INSERT OR REPLACE INTO taraf_serap (semester_id, rombongan_belajar_id, kode_mapel, nilai, keterangan) VALUES (?, ?, ?, ?, ?)", params: [...kunci, m.manual, m.keterangan.trim() || null] };
			})));
			asli.value = isian();
			toast.add({ title: "Taraf serap tersimpan", color: "success" });
		}
		catch (e) {
			toast.add({ title: "Gagal menyimpan", description: pesanError(e), color: "error" });
		}
		finally {
			menyimpan.value = false;
		}
	}

	function pakaiOtomatis(k: SerapKelas) {
		k.mapel.forEach((m) => {
			m.manual = null;
		});
	}

	// Identitas sekolah, kepala sekolah, wali tiap kelas, tempat & tanggal (sama dengan Cetak Rapor).
	async function siapkan(sem: string): Promise<{ info: SerapInfo, daftar: SerapKelas[] }> {
		const sekolah = await db.first<{ nama: string, kecamatan: string | null, kepsek_ptk_id: string | null }>("SELECT nama, kecamatan, kepsek_ptk_id FROM sekolah LIMIT 1");
		const tempat = (await db.getSetting("rapor_tempat")) ?? (sekolah?.kecamatan?.replace(/^kec(amatan)?\.?\s*/i, "") ?? "");
		const tanggal = (await db.getSetting(`rapor_tanggal:${sem}`)) ?? new Date().toLocaleDateString("sv-SE");
		const daftar = await Promise.all(kelas.value.map(async k => ({ ...k, mapel: k.mapel.map(m => ({ ...m })), wali: await penanda(wali.get(k.rombelId)) })));
		return {
			info: {
				sekolah: sekolah?.nama ?? "",
				semester: sem.endsWith("1") ? "Ganjil" : "Genap",
				tahunAjaran: tahunAjaran(sem),
				kepsek: await penanda(sekolah?.kepsek_ptk_id),
				tempatTanggal: tempatTanggal(tempat, tanggal)
			},
			daftar
		};
	}

	// Cetak: lembar hanya dirender selama dialog cetak terbuka, lalu dikosongkan lagi (afterprint).
	const cetakan = ref<{ info: SerapInfo, kelas: SerapKelas[], rekap: SerapKelas[] | null }>();
	const mencetak = ref(false);
	useEventListener(window, "afterprint", () => {
		cetakan.value = undefined;
	});
	useHead({ style: [{ key: "serap-page", textContent: "@page { size: 210mm 297mm; margin: 0; }" }] });
	// keluaran "pdf": lembar yang sama langsung disimpan ke Downloads (Windows).
	async function cetak(jenis: "kelas" | "semua" | "rekap", keluaran: "cetak" | "pdf" = "cetak") {
		const sem = session.value?.semesterId;
		if (!sem)
			return;
		mencetak.value = true;
		try {
			const { info, daftar } = await siapkan(sem);
			cetakan.value = {
				info,
				kelas: jenis === "kelas" ? daftar.filter(k => k.rombelId === rombelId.value) : jenis === "semua" ? daftar : [],
				rekap: jenis === "kelas" ? null : daftar
			};
			await nextTick();
			if (keluaran === "pdf") {
				const siapa = jenis === "kelas" ? (kini.value?.nama ?? "") : jenis === "semua" ? "Semua Kelas" : "Rekap";
				const path = await simpanPdf(`Taraf Serap ${siapa} ${semesterLabel(sem).replace("/", "-")}`, { w: 210, h: 297 });
				cetakan.value = undefined;
				toast.add({ title: "PDF tersimpan di Downloads", description: path, color: "success", icon: "lucide:file-check" });
			}
			else {
				window.print();
			}
		}
		catch (e) {
			cetakan.value = undefined;
			toast.add({ title: keluaran === "pdf" ? "Gagal menyimpan PDF" : "Gagal menyiapkan cetak", description: pesanError(e), color: "error" });
		}
		finally {
			mencetak.value = false;
		}
	}
	const cetakItems = computed(() => {
		const pilihan = (k: "cetak" | "pdf") => [
			{ label: `${kini.value?.nama ?? "Kelas ini"}`, icon: "lucide:file-text", onSelect: () => cetak("kelas", k) },
			{ label: `Semua kelas + rekap (${kelas.value.length + 1} lembar)`, icon: "lucide:files", onSelect: () => cetak("semua", k) },
			{ label: "Rekap saja", icon: "lucide:table", onSelect: () => cetak("rekap", k) }
		];
		return [
			[{ label: "Cetak", type: "label" as const }, ...pilihan("cetak")],
			...(bisaPdf() ? [[{ label: "Simpan PDF", type: "label" as const }, ...pilihan("pdf")]] : [])
		];
	});

	async function unduh() {
		const sem = session.value?.semesterId;
		if (!sem)
			return;
		mengunduh.value = true;
		try {
			const { info, daftar } = await siapkan(sem);
			const bytes = buildTarafSerap(info, daftar);
			const path = await invoke<string>("save_to_downloads", { fileName: `Taraf Serap ${semesterLabel(sem).replace("/", "-")}.xlsx`, bytes: Array.from(bytes) });
			toast.add({
				title: "Taraf serap tersimpan di Downloads",
				description: path,
				color: "success",
				actions: [{ label: "Buka Folder", onClick: () => { invoke("reveal_file", { path }); } }]
			});
		}
		catch (e) {
			toast.add({ title: "Gagal membuat Excel", description: pesanError(e), color: "error" });
		}
		finally {
			mengunduh.value = false;
		}
	}

	// Rekap: kolom = gabungan mapel semua kelas (urutan pertama muncul).
	const mapelRekap = computed(() => {
		const m = new Map<string, string>();
		kelas.value.forEach(k => k.mapel.forEach(x => m.has(x.kode) || m.set(x.kode, x.singkat)));
		return [...m].map(([kode, singkat]) => ({ kode, singkat }));
	});
	const sel = (k: SerapKelas, kode: string) => k.mapel.find(m => m.kode === kode);
	const rata = (xs: (number | null)[]) => {
		const ada = xs.filter((x): x is number => x !== null);
		return ada.length ? (ada.reduce((a, b) => a + b, 0) / ada.length).toFixed(2) : "–";
	};
	const angka = (x: number | null) => (x === null ? "–" : x.toFixed(2));
	const rataKelas = (k: SerapKelas) => rata(k.mapel.map(nilaiDipakai));
	const rataMapel = (kode: string) => rata(kelas.value.map(k => (sel(k, kode) ? nilaiDipakai(sel(k, kode)!) : null)));
	const manualDipakai = (m?: SerapMapel) => m?.manual !== null && m?.manual !== undefined;

	onBeforeRouteLeave(() => !berubah.value || window.confirm("Perubahan taraf serap belum disimpan. Tinggalkan halaman?"));
</script>

<template>
	<ErPage id="taraf-serap" title="Taraf Serap">
		<div v-if="!loading && !kelas.length" class="flex flex-col items-center gap-3 py-24 text-center text-muted">
			<UIcon name="lucide:gauge" class="size-12" />
			<p>Belum ada pembelajaran kelas di semester ini.</p>
		</div>

		<div v-else class="space-y-4">
			<div class="flex flex-wrap items-center gap-2">
				<UTabs
					v-model="tab"
					:items="tabs"
					:content="false"
					class="w-fit" />
				<USelect
					v-if="tab === 'kelas' && kelasItems.length > 1"
					v-model="rombelId"
					:items="kelasItems"
					icon="lucide:layers"
					aria-label="Kelas"
					class="w-36" />
				<div class="ms-auto flex gap-2">
					<UButton
						v-if="berubah"
						label="Simpan"
						icon="lucide:save"
						:loading="menyimpan"
						@click="simpan" />
					<UDropdownMenu :items="cetakItems" :content="{ align: 'end' }">
						<UButton
							:label="bisaPdf() ? 'Cetak / PDF' : 'Cetak'"
							icon="lucide:printer"
							trailing-icon="lucide:chevron-down"
							color="neutral"
							variant="outline"
							:loading="mencetak"
							:disabled="loading" />
					</UDropdownMenu>
					<UButton
						label="Unduh Excel"
						icon="lucide:file-spreadsheet"
						color="neutral"
						variant="outline"
						:loading="mengunduh"
						:disabled="loading"
						@click="unduh" />
				</div>
			</div>

			<USkeleton v-if="loading" class="h-80 w-full" />

			<template v-else-if="tab === 'kelas' && kini">
				<UAlert
					icon="lucide:info"
					color="neutral"
					variant="subtle"
					:description="`Target kurikulum tiap mapel ${TARGET}%. Kolom Otomatis = rata-rata nilai rapor kelas. Isi kolom Manual kalau mau memakai angka lain (mis. dari UAS/UKK); kosongkan untuk kembali ke otomatis.`" />
				<div class="overflow-x-auto rounded-md border border-default">
					<table class="w-full text-sm">
						<thead class="bg-elevated/50 text-xs text-muted">
							<tr>
								<th class="w-10 p-2 text-center">
									No
								</th>
								<th class="p-2 text-left">
									Mata Pelajaran
								</th>
								<th class="w-24 p-2 text-right">
									Target (%)
								</th>
								<th class="w-24 p-2 text-right">
									Otomatis
								</th>
								<th class="w-36 p-2 text-left">
									Manual
								</th>
								<th class="w-28 p-2 text-right">
									Daya serap (%)
								</th>
								<th class="min-w-48 p-2 text-left">
									Keterangan
								</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-default">
							<tr v-for="(m, i) in kini.mapel" :key="m.kode">
								<td class="p-2 text-center tabular-nums text-muted">
									{{ i + 1 }}
								</td>
								<td class="p-2 font-medium">
									{{ m.mapel }}
								</td>
								<td class="p-2 text-right tabular-nums">
									{{ TARGET }}
								</td>
								<td class="p-2 text-right tabular-nums" :class="manualDipakai(m) ? 'text-muted line-through' : ''">
									{{ angka(m.otomatis) }}
								</td>
								<td class="p-1">
									<UInputNumber
										v-model="m.manual"
										:min="0"
										:max="100"
										:step="0.01"
										:format-options="{ maximumFractionDigits: 2 }"
										:placeholder="m.otomatis === null ? 'belum ada' : String(m.otomatis)"
										:aria-label="`Nilai manual ${m.mapel}`"
										size="sm"
										class="w-32" />
								</td>
								<td class="p-2 text-right font-semibold tabular-nums">
									{{ angka(dayaSerap(m)) }}
								</td>
								<td class="p-1">
									<UInput
										v-model="m.keterangan"
										size="sm"
										:aria-label="`Keterangan ${m.mapel}`"
										class="w-full" />
								</td>
							</tr>
						</tbody>
						<tfoot class="border-t border-default bg-elevated/50 font-semibold">
							<tr>
								<td colspan="5" class="p-2 text-right">
									Rata-rata daya serap
								</td>
								<td class="p-2 text-right tabular-nums">
									{{ rata(kini.mapel.map(dayaSerap)) }}
								</td>
								<td class="p-1">
									<UButton
										v-if="kini.mapel.some(manualDipakai)"
										label="Semua otomatis"
										icon="lucide:rotate-ccw"
										size="xs"
										color="neutral"
										variant="ghost"
										@click="pakaiOtomatis(kini)" />
								</td>
							</tr>
						</tfoot>
					</table>
				</div>
			</template>

			<div v-else-if="tab === 'rekap'" class="space-y-2">
				<div class="overflow-x-auto rounded-md border border-default">
					<table class="w-full text-sm">
						<thead class="bg-elevated/50 text-xs text-muted">
							<tr>
								<th class="p-2 text-left">
									Kelas
								</th>
								<th v-for="m in mapelRekap" :key="m.kode" class="p-2 text-right">
									{{ m.singkat }}
								</th>
								<th class="p-2 text-right">
									Rata-rata
								</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-default">
							<tr v-for="k in kelas" :key="k.rombelId">
								<td class="p-2 font-medium">
									{{ k.nama }}
								</td>
								<td
									v-for="m in mapelRekap"
									:key="m.kode"
									class="p-2 text-right tabular-nums"
									:class="manualDipakai(sel(k, m.kode)) ? 'font-semibold text-primary' : ''">
									{{ sel(k, m.kode) ? angka(nilaiDipakai(sel(k, m.kode)!)) : "" }}
								</td>
								<td class="p-2 text-right font-semibold tabular-nums">
									{{ rataKelas(k) }}
								</td>
							</tr>
						</tbody>
						<tfoot class="border-t border-default bg-elevated/50 font-semibold">
							<tr>
								<td class="p-2">
									Rata-rata
								</td>
								<td v-for="m in mapelRekap" :key="m.kode" class="p-2 text-right tabular-nums">
									{{ rataMapel(m.kode) }}
								</td>
								<td />
							</tr>
						</tfoot>
					</table>
				</div>
				<p class="text-xs text-muted">
					Angka berwarna = nilai manual. Target kurikulum semua mapel {{ TARGET }}%, jadi daya serap sama dengan rata-rata nilai.
				</p>
			</div>
		</div>
	</ErPage>

	<!-- Isi yang benar-benar dicetak: hanya tampil saat mencetak, satu lembar per halaman. -->
	<Teleport to="body">
		<div class="cetak-root">
			<template v-if="cetakan">
				<div v-for="k in cetakan.kelas" :key="k.rombelId" class="cetak-siswa">
					<TarafSerapLembar :info="cetakan.info" :kelas="k" />
				</div>
				<div v-if="cetakan.rekap" class="cetak-siswa">
					<TarafSerapLembar :info="cetakan.info" :rekap="cetakan.rekap" />
				</div>
			</template>
		</div>
	</Teleport>
</template>
