<script setup lang="ts">
	const { version } = useAppConfig();
</script>

<template>
	<div class="inline-flex items-center gap-2.5">
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 256 256"
			class="size-7 shrink-0 text-highlighted"
			role="img"
			aria-labelledby="nilapor-docs-logo-title"
		>
			<title id="nilapor-docs-logo-title">NILAPOR</title>
			<path fill="currentColor" d="M40.51 70L40.51 186A14 14 0 0 0 68.51 186L68.51 70A14 14 0 0 0 40.51 70ZM42.39 77L109.36 193A14 14 0 0 0 133.61 179L66.64 63A14 14 0 0 0 42.39 77ZM187.49 70L187.49 186A14 14 0 0 0 215.49 186L215.49 70A14 14 0 0 0 187.49 70Z" />
			<path fill="#10B981" d="M147.49 150L147.49 186A14 14 0 0 0 175.49 186L175.49 150A14 14 0 0 0 147.49 150Z" />
		</svg>
		<span class="text-lg font-bold tracking-tight text-highlighted">NILAPOR</span>
		<UBadge
			v-if="version"
			color="primary"
			variant="subtle"
			size="xs"
			class="font-mono"
		>
			v{{ version }}
		</UBadge>
	</div>
</template>
