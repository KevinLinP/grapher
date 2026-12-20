<script lang="ts">
	import type { ChartState } from '../state/chart.svelte';

	let { chart }: { chart: ChartState } = $props();
	const fred = $derived(chart.derived.sources.filter((s) => s.source === 'FRED'));
	const econ = $derived(chart.derived.sources.some((s) => s.source === 'The Economist'));
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -->
<!-- prettier-ignore -->
<p class="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400" data-testid="sources">
	{#if fred.length}Sources: U.S. Bureau of Labor Statistics, U.S. Census Bureau et al. via FRED ({#each fred as s, i (s.id)}<a class="underline hover:text-zinc-900 dark:hover:text-zinc-100" href={s.sourceUrl} target="_blank" rel="noreferrer" title={s.label}>{s.sourceId}</a>{i < fred.length - 1 ? ', ' : ''}{/each}){/if}
	{#if econ}{fred.length ? ' · ' : 'Sources: '}Big Mac data: <a class="underline hover:text-zinc-900 dark:hover:text-zinc-100" href="https://github.com/TheEconomist/big-mac-data" target="_blank" rel="noreferrer">The Economist</a>, CC BY 4.0{/if}
</p>
