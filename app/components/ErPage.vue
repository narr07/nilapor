<script setup lang="ts">
	// Kerangka halaman ala niluji: UDashboardPanel + UDashboardNavbar (judul, tombol lipat
	// sidebar, opsional tombol kembali) dan slot #right untuk tombol aksi di navbar.
	// Di layar sempit (HP) tombol aksi tidak muat di navbar, jadi dipindah ke baris toolbar
	// di bawahnya yang boleh membungkus. Slot hanya dirender di satu tempat sekaligus.
	defineProps<{ id: string, title: string, back?: string }>();
	const lebar = useMediaQuery("(min-width: 768px)");
</script>

<template>
	<UDashboardPanel :id="id">
		<template #header>
			<UDashboardNavbar :title="title" :ui="{ right: 'gap-2' }">
				<template #leading>
					<UDashboardSidebarCollapse />
					<UButton
						v-if="back"
						icon="lucide:arrow-left"
						variant="ghost"
						:to="back" />
				</template>
				<template v-if="$slots.title" #title>
					<slot name="title" />
				</template>
				<template v-if="lebar" #right>
					<slot name="right" />
				</template>
			</UDashboardNavbar>
			<UDashboardToolbar v-if="!lebar && $slots.right" :ui="{ root: 'h-auto py-2', left: 'flex-wrap gap-2' }">
				<template #left>
					<slot name="right" />
				</template>
			</UDashboardToolbar>
		</template>

		<template #body>
			<slot />
		</template>
	</UDashboardPanel>
</template>
