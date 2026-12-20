<script lang="ts">
	import type { ChartState } from '../state/chart.svelte';

	let { chart }: { chart: ChartState } = $props();
	const fred = $derived(chart.derived.sources.filter((s) => s.source === 'FRED'));
	const econ = $derived(chart.derived.sources.some((s) => s.source === 'The Economist'));
</script>

<p class="text-xs leading-relaxed text-zinc-500" data-testid="sources">
	{#if fred.length}
		<span>Sources: U.S. Bureau of Labor Statistics, U.S. Census Bureau et al. via FRED (</span>
		{#each fred as s, i (s.id)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a
				class="underline hover:text-zinc-700"
				href={s.sourceUrl}
				target="_blank"
				rel="noreferrer"
				title={s.label}
			>
				{s.sourceId}
			</a>{#if i < fred.length - 1}<span>, </span>{/if}
		{/each}<span>)</span>
	{/if}
	{#if econ}
		<span>{fred.length ? '·' : 'Sources:'} Big Mac data:</span>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a
			class="underline hover:text-zinc-700"
			href="https://github.com/TheEconomist/big-mac-data"
			target="_blank"
			rel="noreferrer"
		>
			The Economist
		</a><span>, CC BY 4.0</span>
	{/if}
</p>
