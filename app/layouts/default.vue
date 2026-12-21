<script setup lang="ts">
	const { app } = useAppConfig();
	const route = useRoute();

	const { user, isWali } = useAuth();
	const { hasData, refresh: refreshAppData } = useAppData();
	const { isGuruMode, load: loadMode } = useAppMode();

	const cocok = (to?: string) => !!to && (route.path === to || (to !== "/" && route.path.startsWith(`${to}/`)));

	// Menu tergantung peran. Yang aktif adalah item dengan path terpanjang yang cocok, supaya
	// "Dashboard" (/) tidak ikut menyala di semua halaman.
	const navItems = computed(() => {
		const level = user.value?.level ?? "admin";
		const items = level === "admin" ? adminMenu(hasData.value) : level === "guru" ? guruMenu(isWali.value, isGuruMode.value) : siswaMenu();
		const semua = items.flatMap(i => [i.to, ...(i.children ?? []).map(c => c.to)]).filter((t): t is string => typeof t === "string");
		const terbaik = semua.filter(cocok).sort((a, b) => b.length - a.length)[0];
		const aktif = (to?: string) => !!to && to === terbaik;
		return items.map(i => i.children
			? { ...i, value: String(i.label), children: i.children.map(c => ({ ...c, active: aktif(c.to as string) })) }
			: { ...i, active: aktif(i.to as string) });
	});

	// Grup menu (Data Referensi, Penilaian, Rapor) muncul belakangan setelah data Dapodik terbaca,
	// jadi defaultOpen tidak sempat berlaku. Grup yang baru muncul dibuka; yang ditutup pengguna tetap tertutup.
	const grupTerbuka = ref<string[]>([]);
	const grupDikenal = new Set<string>();
	watch(navItems, (items) => {
		const baru = items.filter(i => i.children && !grupDikenal.has(String(i.label))).map(i => String(i.label));
		baru.forEach(g => grupDikenal.add(g));
		if (baru.length)
			grupTerbuka.value = [...grupTerbuka.value, ...baru];
	}, { immediate: true });

	const open = ref(false);
	const lewatBrowser = diBrowser();

	onMounted(() => {
		void Promise.all([refreshAppData(), loadMode()]);
	});

	watch(() => route.path, () => {
		void refreshAppData();
	});
</script>

<template>
	<UDashboardGroup unit="rem">
		<UDashboardSidebar
			id="default"
			v-model:open="open"
			collapsible
			resizable
			:default-size="17"
			:max-size="24"
			class="bg-elevated/25"
		>
			<template #header="{ collapsed }">
				<NuxtLink to="/" class="flex items-center gap-2 overflow-hidden px-1">
					<SvgoLogo filled :font-controlled="false" class="size-6 shrink-0" />
					<span v-if="!collapsed" class="truncate font-bold">{{ app.name }}</span>
				</NuxtLink>
			</template>

			<template #default="{ collapsed }">
				<UNavigationMenu
					v-model="grupTerbuka"
					:collapsed="collapsed"
					:items="navItems"
					orientation="vertical"
					tooltip
					popover
				/>
			</template>

			<template #footer="{ collapsed }">
				<div class="flex w-full flex-col gap-2">
					<StatusSimpanBrowser v-if="lewatBrowser" :collapsed="collapsed" />
					<UserMenu :collapsed="collapsed" />
				</div>
			</template>
		</UDashboardSidebar>

		<slot />

		<UpdateNotifier />
		<DapodikOtomatis />
	</UDashboardGroup>
</template>
