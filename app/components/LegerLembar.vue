<script setup lang="ts">
	import type { RaporKelas } from "~/composables/useRapor";
	import { dataLeger } from "~/utils/legerExcel";

	// Satu lembar leger nilai rapor satu kelas, kertas mendatar. Angkanya dari dataLeger, sama dengan
	// Excel leger. Kertas = ukuran mendatar (w > h).
	const props = defineProps<{ data: RaporKelas, tempat: string, tanggal: string, kertas: { w: number, h: number } }>();

	const L = computed(() => dataLeger(props.data));
	const angka = (x: number | null, d = 0) => (x === null ? "" : x.toFixed(d));
	const semester = computed(() => `${props.data.semesterKe === 1 ? "Ganjil" : "Genap"} ${props.data.tahunAjaran}`);
	const gayaHalaman = computed(() => ({ width: `${props.kertas.w}mm`, minHeight: `${props.kertas.h - 0.6}mm` }));
	// Banyak siswa = huruf dan baris lebih rapat, supaya satu kelas tetap muat satu halaman.
	const rapat = computed(() => props.data.siswa.length > 24);
</script>

<template>
	<div class="leger" :class="{ rapat }" :style="gayaHalaman">
		<h1>LEGER NILAI RAPOR</h1>
		<p class="sekolah">
			{{ data.sekolah.nama.toUpperCase() }}
		</p>
		<p class="identitas">
			<span>Kelas: {{ data.kelas.nama }}</span>
			<span>Wali Kelas: {{ data.wali?.nama ?? "-" }}</span>
			<span>Semester: {{ semester }}</span>
		</p>
		<table class="tabel">
			<thead>
				<tr>
					<th rowspan="2" class="no">
						No
					</th>
					<th rowspan="2" class="nama">
						Nama Siswa
					</th>
					<th :colspan="L.mapel.length">
						Nilai Mata Pelajaran
					</th>
					<th rowspan="2">
						Jumlah
					</th>
					<th rowspan="2">
						Rata-rata
					</th>
					<th rowspan="2">
						Peringkat
					</th>
					<th colspan="3">
						Ketidakhadiran
					</th>
					<th v-if="L.ekskul.length" :colspan="L.ekskul.length">
						Ekstrakurikuler
					</th>
				</tr>
				<tr>
					<th v-for="m in L.mapel" :key="m.kode">
						{{ m.singkat }}
					</th>
					<th class="hadir">
						S
					</th>
					<th class="hadir">
						I
					</th>
					<th class="hadir">
						A
					</th>
					<th v-for="e in L.ekskul" :key="e" class="ekskul">
						{{ e }}
					</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="(s, i) in data.siswa" :key="s.id">
					<td class="tengah">
						{{ i + 1 }}
					</td>
					<td>{{ s.nama }}</td>
					<td v-for="(v, j) in L.nilai[i]" :key="j" class="tengah">
						{{ angka(v) }}
					</td>
					<td class="tengah">
						{{ L.jumlah[i] }}
					</td>
					<td class="tengah">
						{{ angka(L.rataSiswa[i]!, 2) }}
					</td>
					<td class="tengah">
						{{ L.rank[i] ?? "" }}
					</td>
					<td v-for="(v, j) in L.hadir[i]" :key="`h${j}`" class="tengah">
						{{ v ?? "" }}
					</td>
					<td v-for="(v, j) in L.predikat[i]" :key="`e${j}`" class="tengah">
						{{ v ?? "" }}
					</td>
				</tr>
			</tbody>
			<tfoot>
				<tr>
					<td colspan="2" class="tengah">
						Rata-rata Kelas
					</td>
					<td v-for="(v, j) in L.rataMapel" :key="j" class="tengah">
						{{ angka(v, 2) }}
					</td>
					<td class="tengah">
						{{ angka(L.rataJumlah, 2) }}
					</td>
					<td class="tengah">
						{{ angka(L.rataRata, 2) }}
					</td>
					<td :colspan="4 + L.ekskul.length" />
				</tr>
			</tfoot>
		</table>
		<div class="ttd">
			<div>
				<p>Mengetahui,</p>
				<p>Kepala Sekolah</p>
				<div class="ruang" />
				<p class="nama-ttd">
					{{ data.kepsek?.nama || "...................................." }}
				</p>
				<p>NIP. {{ data.kepsek?.nip || "" }}</p>
			</div>
			<div>
				<p>{{ tempatTanggal(tempat, tanggal) }}</p>
				<p>Wali Kelas</p>
				<div class="ruang" />
				<p class="nama-ttd">
					{{ data.wali?.nama || "...................................." }}
				</p>
				<p>NIP. {{ data.wali?.nip || "" }}</p>
			</div>
		</div>
	</div>
</template>

<style>
	/* Halaman mendatar; margin di dalam halaman (@page margin 0), jadi browser tidak mencetak tanggal/URL. */
	.leger { box-sizing: border-box; padding: 8mm 12mm 6mm 15mm; font-family: Arial, Helvetica, sans-serif; font-size: 9pt; line-height: 1.25; color: #000; background: #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.25); }
	.leger.rapat { font-size: 8pt; }
	.leger h1 { text-align: center; font-size: 13pt; font-weight: bold; margin: 0; }
	.leger .sekolah { text-align: center; font-weight: bold; margin: 0 0 6px; }
	.leger .identitas { display: flex; gap: 28px; margin: 0 0 4px; font-weight: bold; }
	.leger .tabel { width: 100%; border-collapse: collapse; }
	.leger .tabel th, .leger .tabel td { border: 1px solid #000; padding: 2px 4px; }
	.leger.rapat .tabel th, .leger.rapat .tabel td { padding: 0 3px; }
	.leger .tabel th { background: #d9ead3; text-align: center; vertical-align: middle; font-size: 7.5pt; line-height: 1.15; }
	.leger .tabel td { white-space: nowrap; }
	.leger .tabel .no { width: 26px; }
	.leger .tabel { table-layout: auto; }
	.leger .tabel .hadir { width: 22px; }
	.leger .tabel .ekskul { max-width: 64px; }
	.leger .tabel tfoot td { background: #f2f2f2; font-weight: bold; }
	.leger .tengah { text-align: center; }
	.leger .ttd { display: flex; justify-content: space-between; margin-top: 8px; padding: 0 40px; text-align: center; break-inside: avoid; }
	.leger .ttd p { margin: 0; }
	.leger .ttd .ruang { height: 42px; }
	.leger .ttd .nama-ttd { font-weight: bold; text-decoration: underline; }
	.leger * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
	@media print { .leger { box-shadow: none; } }
</style>
