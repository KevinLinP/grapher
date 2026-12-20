<script lang="ts">
	import type { DisplayMode } from '../math';
	import { groups } from '../series/catalog';
	import type { ChartState } from '../state/chart.svelte';
	import type { RebaseMode, RefConfig } from '../state/derive';
	import Segmented from './Segmented.svelte';

	let { chart }: { chart: ChartState } = $props();

	const rb = $derived(chart.config.rebase);
	const ref = $derived(rb.ref);
	const refGroup = $derived(ref.kind === 'fixedRate' ? 'cpi-all' : ref.group);
	const fit = $derived(chart.derived.fit);

	function setKind(kind: RefConfig['kind']) {
		if (kind === ref.kind) return;
		if (kind === 'series') chart.setRef({ kind, group: refGroup });
		else if (kind === 'fit') chart.setRef({ kind, group: refGroup, fitStart: '2010-01-01' });
		else chart.setRef({ kind, ratePct: 2 });
	}
	function setGroup(group: string) {
		if (ref.kind === 'series') chart.setRef({ kind: 'series', group });
		else if (ref.kind === 'fit') chart.setRef({ kind: 'fit', group, fitStart: ref.fitStart });
	}
	const modeOptions: { value: RebaseMode; label: string }[] = [
		{ value: 'none', label: 'None' },
		{ value: 'index', label: 'Index' },
		{ value: 'divide', label: 'Divide by' }
	];
	const input =
		'w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-800 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100';
	const lbl = 'mb-1 block text-xs text-zinc-500 dark:text-zinc-400';
</script>

<div class="space-y-3">
	<Segmented
		label="Rebase"
		options={modeOptions}
		value={rb.mode}
		onselect={(m) => chart.setMode(m as RebaseMode)}
	/>

	{#if rb.mode !== 'none'}
		<label class="block">
			<span class={lbl}>{rb.mode === 'index' ? 'Index = 100 at (t0)' : 'Reference date (t0)'}</span>
			<input
				type="date"
				aria-label="t0 date"
				class={input}
				value={chart.derived.t0 ?? ''}
				onchange={(e) => chart.setT0(e.currentTarget.value || null)}
			/>
		</label>
	{/if}

	{#if rb.mode === 'divide'}
		<label class="block">
			<span class={lbl}>Reference</span>
			<select
				aria-label="Reference type"
				class={input}
				value={ref.kind}
				onchange={(e) => setKind(e.currentTarget.value as RefConfig['kind'])}
			>
				<option value="series">Another series</option>
				<option value="fit">Exponential fit of a series</option>
				<option value="fixedRate">Fixed annual growth rate</option>
			</select>
		</label>

		{#if ref.kind === 'series' || ref.kind === 'fit'}
			<label class="block">
				<span class={lbl}>{ref.kind === 'fit' ? 'Fit series' : 'Series'}</span>
				<select
					aria-label="Reference series"
					class={input}
					value={refGroup}
					onchange={(e) => setGroup(e.currentTarget.value)}
				>
					{#each groups() as g (g.group)}
						<option value={g.group}>{g.label}</option>
					{/each}
				</select>
			</label>
		{/if}

		{#if ref.kind === 'fit'}
			<label class="block">
				<span class={lbl}>Fit start (runs to the end of the series)</span>
				<input
					type="date"
					aria-label="Fit start date"
					class={input}
					value={ref.fitStart}
					onchange={(e) => e.currentTarget.value && chart.setFitStart(e.currentTarget.value)}
				/>
			</label>
			<p
				data-testid="fit-stats"
				class="rounded-md bg-zinc-100 px-2 py-1.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
			>
				{#if fit}
					Growth <strong>{(fit.annualRate * 100).toFixed(2)}%</strong> / yr · R²
					<strong>{fit.r2.toFixed(3)}</strong>
					<span class="text-zinc-500 dark:text-zinc-400">({fit.n} pts, to {fit.endDate})</span>
				{:else}
					Not enough data for a fit.
				{/if}
			</p>
		{/if}

		{#if ref.kind === 'fixedRate'}
			<label class="block">
				<span class={lbl}>Annual growth rate (%)</span>
				<input
					type="number"
					step="0.1"
					aria-label="Growth rate (% per year)"
					class={input}
					value={ref.ratePct}
					oninput={(e) => {
						const n = e.currentTarget.valueAsNumber;
						if (Number.isFinite(n)) chart.setRatePct(n);
					}}
				/>
			</label>
		{/if}

		<Segmented
			label="Display"
			options={[
				{ value: 'ratio', label: 'Ratio' },
				{ value: 'atT0', label: 'In t0 terms' }
			]}
			value={rb.display}
			onselect={(d) => chart.setDisplay(d as DisplayMode)}
		/>
	{/if}
</div>
