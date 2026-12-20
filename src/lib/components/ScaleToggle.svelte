<script lang="ts">
	import type { Scale } from '../state/derive';
	import type { ChartState } from '../state/chart.svelte';
	import Segmented from './Segmented.svelte';

	let { chart }: { chart: ChartState } = $props();
</script>

<Segmented
	label="Y scale"
	options={[
		{ value: 'linear', label: 'Linear' },
		{ value: 'log', label: 'Log' }
	]}
	value={chart.config.scale}
	onselect={(v) => chart.setScale(v as Scale)}
/>
