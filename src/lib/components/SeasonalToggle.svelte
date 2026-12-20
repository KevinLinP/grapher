<script lang="ts">
	import type { Seasonal } from '../series/types';
	import type { ChartState } from '../state/chart.svelte';
	import Segmented from './Segmented.svelte';

	let { chart }: { chart: ChartState } = $props();
</script>

<Segmented
	label="Seasonal adjustment"
	options={[
		{ value: 'sa', label: 'Seasonally adj.' },
		{ value: 'nsa', label: 'Not adj.' }
	]}
	value={chart.config.seasonal}
	onselect={(v) => chart.setSeasonal(v as Seasonal)}
/>
