<script setup lang="ts">
	import type { Penanda } from "~/composables/useRapor";
	import type { SerapInfo, SerapKelas } from "~/utils/tarafSerap";
	import { dayaSerap, nilaiDipakai, TARGET } from "~/utils/tarafSerap";

	// Satu lembar A4 Laporan Pencapaian Target Kurikulum dan Daya Serap: per kelas (kelas) atau
	// rekap semua kelas (rekap). Isinya sama dengan Excel taraf serap.
	const props = defineProps<{ info: SerapInfo, kelas?: SerapKelas, rekap?: SerapKelas[] }>();

	const angka = (x: number | null, desimal = 2) => (x === null ? "" : x.toFixed(desimal));
	const rata = (xs: (number | null)[]) => {
		const ada = xs.filter((x): x is number => x !== null);
		return ada.length ? ada.reduce((a, b) => a + b, 0) / ada.length : null;
	};
	const jumlah = (xs: (number | null)[]) => xs.reduce<number>((a, b) => a + (b ?? 0), 0);

	const mapel = computed(() => {
		const m = new Map<string, string>();
		props.rekap?.forEach(k => k.mapel.forEach(x => m.has(x.kode) || m.set(x.kode, x.singkat)));
		return [...m].map(([kode, singkat]) => ({ kode, singkat }));
	});
	// Tabel rekap: A = target (100 kalau kelas punya mapel itu), B = rata-rata nilai.
	const tabel = computed(() => [
		{ judul: "A. Target Kurikulum (%)", desimal: 0, isi: (k: SerapKelas, kode: string) => (k.mapel.find(m => m.kode === kode) ? TARGET : null) },
		{ judul: "B. Rata-rata Nilai Rapor / Daya Serap (%)", desimal: 2, isi: (k: SerapKelas, kode: string) => {
			const m = k.mapel.find(x => x.kode === kode);
			return m ? nilaiDipakai(m) : null;
		} }
	].map(t => ({
		judul: t.judul,
		desimal: t.desimal,
		baris: (props.rekap ?? []).map(k => ({ nama: k.nama, v: mapel.value.map(m => t.isi(k, m.kode)) })),
		kaki: mapel.value.map(m => rata((props.rekap ?? []).map(k => t.isi(k, m.kode))))
	})));
	const ttd = computed<[string[], Penanda | null][]>(() => props.kelas
		? [[["Mengetahui,", "Kepala Sekolah"], props.info.kepsek], [[props.info.tempatTanggal, "Guru Kelas"], props.kelas.wali]]
		: [[["Mengetahui,", "Pengawas SD Kecamatan"], null], [[props.info.tempatTanggal, "Kepala Sekolah"], props.info.kepsek]]);
</script>

<template>
	<div class="serap" :class="{ 'serap-rekap': rekap }">
		<template v-if="kelas">
			<h1>LAPORAN PENCAPAIAN TARGET KURIKULUM<br>DAN DAYA SERAP</h1>
			<table class="identitas">
				<tbody>
					<tr><td>Nama Sekolah</td><td>:</td><td>{{ info.sekolah }}</td></tr>
					<tr><td>Kelas</td><td>:</td><td>{{ kelas.nama }}</td></tr>
					<tr><td>Semester</td><td>:</td><td>{{ info.semester }}</td></tr>
					<tr><td>Tahun Ajaran</td><td>:</td><td>{{ info.tahunAjaran }}</td></tr>
				</tbody>
			</table>
			<table class="tabel">
				<thead>
					<tr>
						<th class="no">
							No
						</th>
						<th>Mata Pelajaran</th>
						<th class="angka">
							Target Kurikulum (%)
						</th>
						<th class="angka">
							Rata-rata Nilai Rapor
						</th>
						<th class="angka">
							Daya Serap (%)
						</th>
						<th class="ket">
							Keterangan
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(m, i) in kelas.mapel" :key="m.kode">
						<td class="tengah">
							{{ i + 1 }}
						</td>
						<td>{{ m.mapel }}</td>
						<td class="tengah">
							{{ TARGET }}
						</td>
						<td class="tengah">
							{{ angka(nilaiDipakai(m)) }}
						</td>
						<td class="tengah">
							{{ angka(dayaSerap(m)) }}
						</td>
						<td>{{ m.keterangan }}</td>
					</tr>
				</tbody>
				<tfoot>
					<tr>
						<td colspan="2" class="tengah">
							Jumlah
						</td>
						<td class="tengah">
							{{ TARGET * kelas.mapel.length }}
						</td>
						<td class="tengah">
							{{ angka(jumlah(kelas.mapel.map(nilaiDipakai))) }}
						</td>
						<td class="tengah">
							{{ angka(jumlah(kelas.mapel.map(dayaSerap))) }}
						</td>
						<td />
					</tr>
					<tr>
						<td colspan="2" class="tengah">
							Rata-rata
						</td>
						<td class="tengah">
							{{ TARGET }}
						</td>
						<td class="tengah">
							{{ angka(rata(kelas.mapel.map(nilaiDipakai))) }}
						</td>
						<td class="tengah">
							{{ angka(rata(kelas.mapel.map(dayaSerap))) }}
						</td>
						<td />
					</tr>
				</tfoot>
			</table>
		</template>

		<template v-else-if="rekap">
			<h1>REKAP PENCAPAIAN TARGET KURIKULUM<br>DAN DAYA SERAP</h1>
			<p class="sub">
				{{ info.sekolah }} · Semester {{ info.semester }} {{ info.tahunAjaran }}
			</p>
			<template v-for="t in tabel" :key="t.judul">
				<p class="judul-tabel">
					{{ t.judul }}
				</p>
				<table class="tabel">
					<thead>
						<tr>
							<th class="no">
								No
							</th>
							<th>Kelas</th>
							<th v-for="m in mapel" :key="m.kode">
								{{ m.singkat }}
							</th>
							<th>Jumlah</th>
							<th>Rata-rata</th>
						</tr>
					</thead>
					<tbody>
						<tr v-for="(b, i) in t.baris" :key="b.nama">
							<td class="tengah">
								{{ i + 1 }}
							</td>
							<td>{{ b.nama }}</td>
							<td v-for="(v, j) in b.v" :key="j" class="tengah">
								{{ angka(v, t.desimal) }}
							</td>
							<td class="tengah">
								{{ angka(jumlah(b.v), t.desimal) }}
							</td>
							<td class="tengah">
								{{ angka(rata(b.v), t.desimal) }}
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td colspan="2" class="tengah">
								Rata-rata
							</td>
							<td v-for="(v, j) in t.kaki" :key="j" class="tengah">
								{{ angka(v, t.desimal) }}
							</td>
							<td colspan="2" />
						</tr>
					</tfoot>
				</table>
			</template>
			<p class="catatan">
				Keterangan: rata-rata nilai rapor tiap mata pelajaran per kelas; target kurikulum {{ TARGET }}%.
			</p>
		</template>

		<div class="ttd">
			<div v-for="([judul, p], i) in ttd" :key="i">
				<p v-for="j in judul" :key="j">
					{{ j }}
				</p>
				<div class="ruang" />
				<p class="nama">
					{{ p?.nama || "...................................." }}
				</p>
				<p>NIP. {{ p?.nip || "" }}</p>
			</div>
		</div>
	</div>
</template>

<style>
	/* Satu halaman A4 penuh; margin di dalam halaman (@page margin 0), jadi browser tidak mencetak tanggal/URL. */
	.serap { width: 210mm; height: 296.4mm; box-sizing: border-box; padding: 15mm 15mm 15mm 20mm; overflow: hidden; font-family: Arial, Helvetica, sans-serif; font-size: 11pt; line-height: 1.4; color: #000; background: #fff; }
	.serap-rekap { font-size: 9pt; padding: 12mm 10mm 12mm 12mm; }
	.serap h1 { text-align: center; font-size: 13pt; font-weight: bold; margin: 0 0 14px; }
	.serap .sub { text-align: center; margin: -8px 0 12px; font-weight: bold; }
	.serap .identitas { border-collapse: collapse; margin-bottom: 12px; }
	.serap .identitas td { padding: 1px 6px 1px 0; font-weight: bold; }
	.serap .identitas td:first-child { width: 120px; }
	.serap .judul-tabel { font-weight: bold; margin: 10px 0 4px; }
	.serap .tabel { width: 100%; border-collapse: collapse; }
	.serap .tabel th, .serap .tabel td { border: 1px solid #000; padding: 4px 6px; }
	.serap-rekap .tabel th, .serap-rekap .tabel td { padding: 3px 3px; }
	.serap .tabel th { background: #d9ead3; text-align: center; vertical-align: middle; }
	.serap .tabel tfoot td { background: #f2f2f2; font-weight: bold; }
	.serap .tabel .no { width: 32px; }
	.serap .tabel .angka { width: 90px; }
	.serap .tabel .ket { width: 120px; }
	.serap .tengah { text-align: center; }
	.serap .catatan { margin: 8px 0 0; font-style: italic; }
	.serap .ttd { display: flex; justify-content: space-between; margin-top: 28px; text-align: center; break-inside: avoid; }
	.serap .ttd > div { width: 45%; }
	.serap .ttd p { margin: 0; }
	.serap .ttd .ruang { height: 64px; }
	.serap .ttd .nama { font-weight: bold; text-decoration: underline; }
	.serap * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
</style>
