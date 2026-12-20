<script lang="ts">
	import * as d3 from 'd3';
	import { dateToT, tToDate, type TimePoint } from '../math';
	import type { ChartState } from '../state/chart.svelte';
	import { fmtTick, fmtValue, MARGIN as m } from './format';

	let {
		chart,
		width = 900,
		height = 460
	}: { chart: ChartState; width?: number; height?: number } = $props();

	const uid = $props.id();
	const DAY = 86_400_000;

	const iw = $derived(Math.max(10, width - m.left - m.right));
	const ih = $derived(Math.max(10, height - m.top - m.bottom));
	const extent = $derived(chart.derived.extent);
	const series = $derived(chart.derived.series);

	const xFull = $derived(extent ? d3.scaleUtc().domain(extent).range([0, iw]) : null);
	const domain = $derived.by((): [number, number] | null => {
		if (!extent) return null;
		const v = chart.config.view;
		if (!v) return extent;
		const a = Math.max(extent[0], dateToT(v[0]));
		const b = Math.min(extent[1], dateToT(v[1]));
		return b > a ? [a, b] : extent;
	});
	const x = $derived(domain ? d3.scaleUtc().domain(domain).range([0, iw]) : null);

	const y = $derived.by(() => {
		if (!domain) return null;
		let lo = Infinity;
		let hi = -Infinity;
		const scan = (visibleOnly: boolean) => {
			for (const s of series)
				for (const p of s.points) {
					if (visibleOnly && (p.t < domain[0] || p.t > domain[1])) continue;
					if (p.v < lo) lo = p.v;
					if (p.v > hi) hi = p.v;
				}
		};
		scan(true);
		if (!isFinite(lo)) scan(false);
		if (!isFinite(lo)) return null;
		if (lo === hi) {
			lo *= 0.9;
			hi = hi * 1.1 || 1;
		}
		if (chart.config.scale === 'log') {
			return d3
				.scaleLog()
				.domain([lo / 1.08, hi * 1.08])
				.nice()
				.range([ih, 0]);
		}
		const pad = (hi - lo) * 0.05;
		return d3
			.scaleLinear()
			.domain([lo - pad, hi + pad])
			.nice()
			.range([ih, 0]);
	});

	const xTicks = $derived(x ? x.ticks(Math.max(2, Math.floor(iw / 90))) : []);
	const yTicks = $derived.by(() => {
		if (!y) return [];
		const log = chart.config.scale === 'log';
		let t = y.ticks(log ? 12 : 6);
		const isDecade = (v: number) => Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-9;
		if (log) {
			t = t.filter((v) => {
				const m = v / Math.pow(10, Math.floor(Math.log10(v)));
				return Math.abs(m - 1) < 1e-9 || Math.abs(m - 2) < 1e-9 || Math.abs(m - 5) < 1e-9;
			});
		}
		// Keep labels at least 22px apart; on log, decades take priority over 2/5 steps.
		const order = log ? [...t.filter(isDecade), ...t.filter((v) => !isDecade(v))] : t;
		const kept: number[] = [];
		for (const v of order) {
			const px = y(v);
			if (kept.every((k) => Math.abs(y(k) - px) >= 22)) kept.push(v);
		}
		kept.sort((a, b) => a - b);
		return kept;
	});
	const xFormat = $derived(x ? x.tickFormat() : () => '');

	const lines = $derived.by(() => {
		const xs = x;
		const ys = y;
		if (!xs || !ys || !domain) return [];
		const gen = d3
			.line<TimePoint>()
			.x((p) => xs(p.t))
			.y((p) => ys(p.v));
		return series.map((s) => {
			const visible = s.points.filter(
				(p) => p.t >= domain[0] - 400 * DAY && p.t <= domain[1] + 400 * DAY
			);
			const inView = s.points.filter((p) => p.t >= domain[0] && p.t <= domain[1]);
			return { s, d: gen(visible) ?? '', dots: inView.length <= 80 ? inView : [] };
		});
	});

	const t0X = $derived.by(() => {
		const t0 = chart.derived.t0;
		if (!t0 || !x || !domain) return null;
		const t = dateToT(t0);
		return t >= domain[0] && t <= domain[1] ? x(t) : null;
	});

	// ---- hover ----
	let hoverT = $state<number | null>(null);
	const bisector = d3.bisector<TimePoint, number>((p) => p.t);
	const bisect = (pts: TimePoint[], t: number) => bisector.center(pts, t);
	const hover = $derived.by(() => {
		if (hoverT === null || !x || !domain) return null;
		const rows = series
			.map((s) => {
				if (!s.points.length) return null;
				const p = s.points[bisect(s.points, hoverT!)];
				if (p.t < domain[0] - 200 * DAY || p.t > domain[1] + 200 * DAY) return null;
				return { s, p };
			})
			.filter((r) => r !== null);
		if (!rows.length) return null;
		const nearest = rows.reduce((a, b) =>
			Math.abs(a.p.t - hoverT!) <= Math.abs(b.p.t - hoverT!) ? a : b
		);
		return { rows, t: nearest.p.t, px: x(nearest.p.t) };
	});

	// ---- tooltip placement: beside the crosshair, in the vertical band farthest from data ----
	let tipW = $state(0);
	let tipH = $state(0);
	const tip = $derived.by(() => {
		if (!hover || !x || !y) return null;
		const rowsN = hover.rows.length;
		const w = tipW || 200;
		const h = tipH || 34 + rowsN * 18;
		const gap = 14;
		const right = hover.px + gap + w <= iw - 4 || hover.px + gap + w <= hover.px - gap;
		const left = right ? hover.px + gap : hover.px - gap - w;
		const x0 = Math.max(0, left);
		const x1 = x0 + w;
		// y positions of data (visible lines under the tooltip's x-span) plus hovered points.
		const ys: number[] = hover.rows.map((r) => y(r.p.v));
		for (const l of series)
			for (const p of l.points) {
				const px = x(p.t);
				if (px >= x0 - 8 && px <= x1 + 8) ys.push(y(p.v));
			}
		const maxTop = Math.max(4, ih - h - 4);
		let best = 4;
		let bestScore = -Infinity;
		for (let i = 0; i <= 24; i++) {
			const top = 4 + ((maxTop - 4) * i) / 24;
			let d = Infinity;
			for (const yy of ys) {
				const dist = yy < top ? top - yy : yy > top + h ? yy - top - h : 0;
				if (dist < d) d = dist;
				if (d === 0) break;
			}
			// slight preference for the top on ties
			const score = d - i * 0.01;
			if (score > bestScore) {
				bestScore = score;
				best = top;
			}
		}
		return { left: x0, top: best };
	});

	// t0 label sits on the inner side of the line so it never clips at the plot edges.
	const t0Label = $derived.by(() => {
		if (t0X === null) return null;
		const text = chart.derived.t0 ? `t0 · ${chart.derived.t0.slice(0, 7)}` : 't0';
		const w = text.length * 5.6 + 8;
		const flip = t0X + 4 + w > iw;
		return { text, w, x: flip ? t0X - 4 - w : t0X + 4 };
	});

	function onMove(e: PointerEvent) {
		if (!x) return;
		const rect = (e.currentTarget as SVGRectElement).getBoundingClientRect();
		hoverT = x.invert(e.clientX - rect.left).getTime();
	}

	// ---- zoom (wheel) & pan (drag) ----
	let overlay = $state<SVGRectElement>();
	let zoomBehavior = $state.raw<d3.ZoomBehavior<SVGRectElement, unknown>>();
	let lastEmitted: string | null = null;
	const viewKey = (v: [string, string] | null) => (v ? v.join('|') : 'full');

	function transformFor(view: [string, string] | null) {
		if (!view || !xFull) return d3.zoomIdentity;
		const k = iw / (xFull(dateToT(view[1])) - xFull(dateToT(view[0])));
		return d3.zoomIdentity.translate(-xFull(dateToT(view[0])) * k, 0).scale(k);
	}

	$effect(() => {
		if (!overlay || !extent || !xFull || width <= 0) return;
		const node = overlay;
		const full = xFull;
		const span = extent[1] - extent[0];
		const zb = d3
			.zoom<SVGRectElement, unknown>()
			.extent([
				[0, 0],
				[iw, ih]
			])
			.translateExtent([
				[0, 0],
				[iw, ih]
			])
			.scaleExtent([1, Math.max(1, span / (60 * DAY))])
			.filter((e: Event) => e.type !== 'dblclick' && !(e as MouseEvent).button)
			.on('zoom', (e: d3.D3ZoomEvent<SVGRectElement, unknown>) => {
				if (!e.sourceEvent) return;
				const [a, b] = e.transform.rescaleX(full).domain();
				const v: [string, string] | null =
					e.transform.k <= 1.0001 ? null : [tToDate(a.getTime()), tToDate(b.getTime())];
				lastEmitted = viewKey(v);
				chart.setView(v);
			});
		const sel = d3.select(node);
		sel.call(zb);
		zoomBehavior = zb;
		return () => {
			sel.on('.zoom', null);
		};
	});

	$effect(() => {
		const zb = zoomBehavior;
		const v = chart.config.view;
		if (!zb || !overlay) return;
		const key = viewKey(v);
		if (key === lastEmitted) return;
		lastEmitted = null;
		const target = transformFor(v);
		const cur = d3.zoomTransform(overlay);
		if (Math.abs(cur.k - target.k) > 1e-6 || Math.abs(cur.x - target.x) > 0.01)
			zb.transform(d3.select(overlay), target);
	});
</script>

<div class="relative" style="width:{width}px; height:{height}px">
	<svg {width} {height} role="img" aria-label="Time series chart" class="block select-none">
		<defs>
			<clipPath id="clip-{uid}"><rect width={iw} height={ih + 4} y={-2} /></clipPath>
		</defs>
		<text
			x={0}
			y={14}
			class="fill-zinc-600 dark:fill-zinc-300"
			font-size="12"
			data-testid="y-label"
		>
			{chart.derived.yLabel}
		</text>
		<g transform="translate({m.left},{m.top})">
			{#if x && y}
				{#each yTicks as t (t)}
					<line x1={0} x2={iw} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
					<text
						x={-8}
						y={y(t)}
						dy="0.32em"
						text-anchor="end"
						font-size="11"
						class="fill-zinc-500 dark:fill-zinc-400"
					>
						{fmtTick(t)}
					</text>
				{/each}
				<line x1={0} x2={iw} y1={ih} y2={ih} stroke="var(--axis)" />
				{#each xTicks as t (t.getTime())}
					<line x1={x(t)} x2={x(t)} y1={ih} y2={ih + 4} stroke="var(--axis)" />
					<text
						x={x(t)}
						y={ih + 17}
						text-anchor="middle"
						font-size="11"
						class="fill-zinc-500 dark:fill-zinc-400"
					>
						{xFormat(t)}
					</text>
				{/each}

				<g clip-path="url(#clip-{uid})">
					{#if t0X !== null}
						<line
							x1={t0X}
							x2={t0X}
							y1={0}
							y2={ih}
							stroke="var(--t0)"
							stroke-dasharray="4 4"
							opacity="0.7"
							data-testid="t0-line"
						/>
					{/if}
					{#each lines as l (l.s.id)}
						<path
							d={l.d}
							fill="none"
							stroke={l.s.color}
							stroke-width="2"
							stroke-linejoin="round"
							data-series={l.s.id}
						/>
						{#each l.dots as p (p.t)}
							<circle cx={x(p.t)} cy={y(p.v)} r="2.5" fill={l.s.color} />
						{/each}
					{/each}
				</g>
				{#if t0Label}
					<g pointer-events="none" data-testid="t0-label">
						<rect
							x={t0Label.x}
							y={1}
							width={t0Label.w}
							height={14}
							rx="3"
							fill="var(--bg)"
							opacity="0.9"
						/>
						<text
							x={t0Label.x + t0Label.w / 2}
							y={11.5}
							text-anchor="middle"
							font-size="10"
							class="fill-zinc-500 dark:fill-zinc-400"
						>
							{t0Label.text}
						</text>
					</g>
				{/if}

				{#if hover}
					<line
						x1={hover.px}
						x2={hover.px}
						y1={0}
						y2={ih}
						stroke="var(--crosshair)"
						stroke-width="1"
						pointer-events="none"
					/>
					{#each hover.rows as r (r.s.id)}
						<circle
							cx={x(r.p.t)}
							cy={y(r.p.v)}
							r="4.5"
							fill={r.s.color}
							stroke="var(--dot-ring)"
							stroke-width="2"
							pointer-events="none"
						/>
					{/each}
				{/if}
			{:else}
				<text
					x={iw / 2}
					y={ih / 2}
					text-anchor="middle"
					class="fill-zinc-400 dark:fill-zinc-500"
					font-size="14"
				>
					No series to display
				</text>
			{/if}
			<rect
				bind:this={overlay}
				width={iw}
				height={ih}
				fill="transparent"
				style="cursor: crosshair; touch-action: none"
				role="presentation"
				onpointermove={onMove}
				onpointerleave={() => (hoverT = null)}
			/>
		</g>
	</svg>

	{#if hover && x && tip}
		<div
			bind:clientWidth={tipW}
			bind:clientHeight={tipH}
			class="pointer-events-none absolute z-10 rounded-md border px-3 py-2 text-xs"
			style="background:var(--tooltip-bg); border-color:var(--tooltip-border); box-shadow:var(--tooltip-shadow); pointer-events:none; left:{m.left +
				tip.left}px; top:{m.top + tip.top}px"
			data-testid="tooltip"
		>
			<div class="mb-1 font-medium text-zinc-700 dark:text-zinc-200">{tToDate(hover.t)}</div>
			{#each hover.rows as r (r.s.id)}
				<div class="flex items-center gap-2 whitespace-nowrap">
					<span class="inline-block size-2 rounded-full" style="background:{r.s.color}"></span>
					<span class="text-zinc-600 dark:text-zinc-300">{r.s.label}</span>
					<span class="ml-auto pl-3 font-medium text-zinc-900 tabular-nums dark:text-zinc-50">
						{fmtValue(r.p.v)}
					</span>
					{#if Math.abs(r.p.t - hover.t) > 45 * DAY}
						<span class="text-zinc-500 dark:text-zinc-400">{tToDate(r.p.t)}</span>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
