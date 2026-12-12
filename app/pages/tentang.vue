<script lang="ts" setup>
	const links = [[
		{ label: "Tentang", icon: "lucide:info", to: "/tentang", exact: true },
		{ label: "Changelog", icon: "lucide:history", to: "/tentang/changelog" }
	]];
</script>

<template>
	<UDashboardPanel id="tentang">
		<template #header>
			<UDashboardNavbar title="Tentang NILAPOR">
				<template #leading>
					<UDashboardSidebarCollapse />
				</template>
			</UDashboardNavbar>

			<UDashboardToolbar>
				<UNavigationMenu :items="links" highlight class="-mx-1 flex-1" />
			</UDashboardToolbar>
		</template>

		<template #body>
			<div class="mx-auto w-full max-w-3xl">
				<NuxtPage />
			</div>
		</template>
	</UDashboardPanel>
</template>
