<script lang="ts" setup>
	import changelogMd from "~~/CHANGELOG.md?raw";

	const rilis = uraiChangelog(changelogMd);
</script>

<template>
	<UChangelogVersions>
		<UChangelogVersion
			v-for="(r, i) in rilis"
			:key="r.versi"
			:title="`Versi ${r.versi}`"
			:description="r.keterangan"
			:badge="{ label: `v${r.versi}`, color: i === 0 ? 'success' : 'primary', variant: 'subtle' }">
			<template #body>
				<div class="space-y-5">
					<section v-for="(b, j) in r.bagian" :key="j">
						<h3 v-if="b.judul" class="mb-2 text-sm font-semibold">
							{{ b.judul }}
						</h3>
						<ul class="space-y-2.5 text-sm">
							<li
								v-for="(p, k) in b.butir"
								:key="k"
								class="flex items-start gap-2.5">
								<UIcon name="lucide:circle-check" class="mt-0.5 size-4 shrink-0 text-primary" />
								<span class="leading-relaxed text-toned">{{ p }}</span>
							</li>
						</ul>
					</section>
				</div>
			</template>
		</UChangelogVersion>
	</UChangelogVersions>
</template>
