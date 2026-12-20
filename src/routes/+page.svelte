<script lang="ts">
	import Chart from '../lib/components/Chart.svelte';
	import Legend from '../lib/components/Legend.svelte';
	import Navigator from '../lib/components/Navigator.svelte';
	import RebaseControls from '../lib/components/RebaseControls.svelte';
	import ScaleToggle from '../lib/components/ScaleToggle.svelte';
	import SeasonalToggle from '../lib/components/SeasonalToggle.svelte';
	import SeriesPicker from '../lib/components/SeriesPicker.svelte';
	import ThemeToggle from '../lib/components/ThemeToggle.svelte';
	import Sources from '../lib/components/Sources.svelte';
	import { ChartState } from '../lib/state/chart.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// svelte-ignore state_referenced_locally
	const chart = new ChartState(data.series);
	let mainWidth = $state(0);
</script>

<svelte:head>
	<title>grapher</title>
</svelte:head>

<div class="flex min-h-screen">
	<aside
		class="w-[280px] shrink-0 space-y-6 overflow-y-auto border-r border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-700 dark:bg-(--surface)"
	>
		<div class="flex items-center justify-between">
			<h1 class="text-xl font-bold tracking-tight">grapher</h1>
			<ThemeToggle />
		</div>
		<SeriesPicker {chart} />
		<SeasonalToggle {chart} />
		<ScaleToggle {chart} />
		<RebaseControls {chart} />
	</aside>
	<main class="flex min-w-0 flex-1 flex-col gap-3 p-6">
		<Legend {chart} />
		<div bind:clientWidth={mainWidth} class="w-full">
			<Chart {chart} width={mainWidth || 900} height={460} />
			<Navigator {chart} width={mainWidth || 900} height={90} />
			<div class="mt-2 pl-[60px]"><Sources {chart} /></div>
		</div>
	</main>
</div>
