<script lang="ts">
	import type { ChartState } from '../state/chart.svelte';

	let { chart }: { chart: ChartState } = $props();
</script>

<div class="space-y-1">
	<ul
		class="flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-800 dark:text-zinc-100"
		aria-label="Legend"
	>
		{#each chart.derived.series as s (s.id)}
			<li class="flex items-center gap-1.5">
				<span class="inline-block w-4 rounded" style="background:{s.color}; height:3px"></span>
				{s.label}
			</li>
		{/each}
	</ul>
	{#each chart.derived.notices as n (n)}
		<p class="text-xs text-amber-700 dark:text-amber-400" role="status">⚠ {n}</p>
	{/each}
</div>
