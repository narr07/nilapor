<script setup lang="ts">
	import type { CalendarDate } from "@internationalized/date";
	import { parseDate } from "@internationalized/date";

	// Isian tanggal berbahasa Indonesia (hh/bb/tttt) di atas UInputDate. Nilai tetap string
	// "YYYY-MM-DD" seperti yang tersimpan di database, jadi pemakai tidak perlu mengubah datanya.
	const model = defineModel<string | null | undefined>();
	defineOptions({ inheritAttrs: false });

	const tanggal = computed<CalendarDate | undefined>({
		get() {
			const v = model.value?.trim();
			if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v))
				return undefined;
			try {
				return parseDate(v);
			}
			catch {
				return undefined;
			}
		},
		set(v) {
			model.value = v ? v.toString() : "";
		}
	});
</script>

<template>
	<UInputDate v-model="tanggal" locale="id-ID" v-bind="$attrs" />
</template>
