<script setup lang="ts">
	import { id } from "@nuxt/ui/locale";
</script>

<template>
	<Html class="overflow-x-hidden">
		<Body class="font-sans antialiased">
			<UApp :locale="id">
				<NuxtLayout>
					<NuxtPage />
				</NuxtLayout>
				<!-- Dialog konfirmasi global untuk useSwal(); tanpa ini swal.confirm tidak pernah muncul. -->
				<SwalDialog />
			</UApp>
		</Body>
	</Html>
</template>
