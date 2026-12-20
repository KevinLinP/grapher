<script lang="ts">
	import * as d3 from 'd3';
	import { dateToT, tToDate, type TimePoint } from '../math';
	import type { ChartState } from '../state/chart.svelte';
	import { MARGIN as base } from './format';

	let {
		chart,
		width = 900,
		height = 90
	}: { chart: ChartState; width?: number; height?: number } = $props();

	const m = { ...base, top: 6, bottom: 20 };
	const iw = $derived(Math.max(10, width - m.left - m.right));
	const ih = $derived(Math.max(10, height - m.top - m.bottom));
	const extent = $derived(chart.derived.extent);
	const x = $derived(extent ? d3.scaleUtc().domain(extent).range([0, iw]) : null);
	const ticks = $derived(x ? x.ticks(Math.max(2, Math.floor(iw / 110))) : []);
	const xFormat = $derived(x ? x.tickFormat() : () => '');

	// Each series is min-max normalised so all remain readable in the mini chart.
	const lines = $derived.by(() => {
		const xs = x;
		if (!xs) return [];
		return chart.derived.series.map((s) => {
			let lo = Infinity;
			let hi = -Infinity;
			for (const p of s.points) {
				if (p.v < lo) lo = p.v;
				if (p.v > hi) hi = p.v;
			}
			const span = hi - lo || 1;
			const gen = d3
				.line<TimePoint>()
				.x((p) => xs(p.t))
				.y((p) => ih - 2 - ((p.v - lo) / span) * (ih - 4));
			return { s, d: gen(s.points) ?? '' };
		});
	});

	let lastEmitted: string | null = null;
	const viewKey = (v: [string, string] | null) => (v ? v.join('|') : 'full');

	// ---- brush ----
	let brushG = $state<SVGGElement>();
	let brush = $state.raw<d3.BrushBehavior<unknown>>();

	$effect(() => {
		if (!brushG || !x || width <= 0) return;
		const xs = x;
		const b = d3
			.brushX()
			.extent([
				[0, 0],
				[iw, ih]
			])
			.on('brush end', (e: d3.D3BrushEvent<unknown>) => {
				if (!e.sourceEvent) return;
				const sel = e.selection as [number, number] | null;
				let v: [string, string] | null = null;
				if (sel && sel[1] - sel[0] > 1 && !(sel[0] <= 0.5 && sel[1] >= iw - 0.5)) {
					v = [tToDate(xs.invert(sel[0]).getTime()), tToDate(xs.invert(sel[1]).getTime())];
				}
				lastEmitted = viewKey(v);
				chart.setView(v);
			});
		const g = d3.select(brushG);
		g.call(b);
		g.select('.selection')
			.attr('fill', 'var(--brush-fill)')
			.attr('fill-opacity', 'var(--brush-fill-opacity)')
			.attr('stroke', 'var(--brush-stroke)')
			.attr('stroke-width', 1);
		brush = b;
		return () => {
			g.on('.brush', null);
			g.selectAll('*').remove();
		};
	});

	$effect(() => {
		const b = brush;
		const v = chart.config.view;
		const xs = x;
		if (!b || !brushG || !xs) return;
		if (viewKey(v) === lastEmitted) return;
		lastEmitted = null;
		const [d0, d1] = xs.domain();
		const sel: [number, number] = v
			? [xs(Math.max(d0.getTime(), dateToT(v[0]))), xs(Math.min(d1.getTime(), dateToT(v[1])))]
			: [0, iw];
		b.move(d3.select(brushG), sel);
	});

	// ---- fit-start marker ----
	let markerG = $state<SVGGElement>();
	const fitStart = $derived.by(() => {
		const r = chart.config.rebase;
		return r.mode === 'divide' && r.ref.kind === 'fit' ? r.ref.fitStart : null;
	});
	const markerX = $derived.by(() => {
		if (fitStart === null || !x) return null;
		const [a, b] = x.domain();
		return x(Math.min(b.getTime(), Math.max(a.getTime(), dateToT(fitStart))));
	});
	$effect(() => {
		if (!markerG || !x) return;
		const xs = x;
		const drag = d3
			.drag<SVGGElement, unknown>()
			.on('drag', (e: d3.D3DragEvent<SVGGElement, unknown, unknown>) => {
				const t = xs.invert(Math.max(0, Math.min(iw, e.x))).getTime();
				chart.setFitStart(tToDate(t));
			});
		const sel = d3.select(markerG);
		sel.call(drag);
		return () => {
			sel.on('.drag', null);
		};
	});
</script>

<svg {width} {height} role="group" aria-label="Timeline navigator" class="block select-none">
	<g transform="translate({m.left},{m.top})">
		<rect width={iw} height={ih} fill="var(--nav-bg)" stroke="var(--nav-border)" />
		{#each lines as l (l.s.id)}
			<path
				d={l.d}
				fill="none"
				stroke={l.s.color}
				stroke-width="1"
				opacity="0.85"
				data-nav-series={l.s.id}
			/>
		{/each}
		<g bind:this={brushG} data-testid="brush"></g>
		{#if markerX !== null}
			<g bind:this={markerG} data-testid="fit-marker" style="cursor: ew-resize">
				<rect x={markerX - 6} y={0} width={12} height={ih} fill="transparent" />
				<line
					x1={markerX}
					x2={markerX}
					y1={0}
					y2={ih}
					stroke="var(--fit-marker)"
					stroke-width="2"
					stroke-dasharray="3 2"
				/>
				<path d="M{markerX - 5},0 h10 l-5,7 z" fill="var(--fit-marker)" />
			</g>
		{/if}
		{#each ticks as t (t.getTime())}
			<text
				x={x!(t)}
				y={ih + 14}
				text-anchor="middle"
				font-size="10"
				class="fill-zinc-500 dark:fill-zinc-400"
			>
				{xFormat(t)}
			</text>
		{/each}
	</g>
</svg>

<style>
	/* Grip bars at both edges of the selection (geometry via CSS so d3 redraws keep them). */
	:global([data-testid='brush'] .handle) {
		fill: var(--brush-handle);
		stroke: var(--brush-handle-ring);
		stroke-width: 1px;
		rx: 2px;
		y: 22%;
		height: 56%;
	}
</style>
