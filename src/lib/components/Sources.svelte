<script lang="ts">
	import type { ChartState } from '../state/chart.svelte';

	let { chart }: { chart: ChartState } = $props();
	const fredGroups = $derived.by(() => {
		const groups: [string, typeof chart.derived.sources][] = [];
		for (const s of chart.derived.sources) {
			if (s.source !== 'FRED') continue;
			const g = groups.find(([a]) => a === s.agency);
			if (g) g[1].push(s);
			else groups.push([s.agency, [s]]);
		}
		return groups;
	});
	const econ = $derived(chart.derived.sources.find((s) => s.source === 'The Economist'));
	const linkCls = 'underline hover:text-zinc-900 dark:hover:text-zinc-100';
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -->
<!-- prettier-ignore -->
<p class="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400" data-testid="sources">
	Sources: {#each fredGroups as [agency, list], gi (agency)}{gi > 0 ? ' · ' : ''}{agency} via FRED ({#each list as s, i (s.id)}<a class={linkCls} href={s.sourceUrl} target="_blank" rel="noreferrer" title={s.label}>{s.sourceId}</a>{i < list.length - 1 ? ', ' : ''}{/each}){/each}{#if econ}{fredGroups.length ? ' · ' : ''}Big Mac data: <a class={linkCls} href={econ.sourceUrl} target="_blank" rel="noreferrer">The Economist</a>, CC BY 4.0{/if}
</p>
