import {
	dateToT,
	defaultDisplay,
	divideBy,
	fitExponential,
	indexTo100,
	tToDate,
	type DisplayMode,
	type ExpFit,
	type Reference,
	type Series
} from '../math';
import { getMeta, groups, variantFor } from '../series/catalog';
import type { Seasonal, SeriesData, SeriesMeta } from '../series/types';

export type Scale = 'linear' | 'log';
export type RebaseMode = 'none' | 'index' | 'divide';
export type RefConfig =
	| { kind: 'series'; group: string }
	| { kind: 'fit'; group: string; fitStart: string }
	| { kind: 'fixedRate'; ratePct: number };

/** Plain serializable UI state (dates are 'YYYY-MM-DD'). */
export interface ChartConfig {
	selectedGroups: string[];
	seasonal: Seasonal;
	scale: Scale;
	/** Visible [start, end] dates, or null for the full range. */
	view: [string, string] | null;
	rebase: { mode: RebaseMode; ref: RefConfig; display: DisplayMode };
	/** Rebase date; null = automatic (latest common date). */
	t0: string | null;
}

export interface PlottedSeries {
	id: string;
	group: string;
	label: string;
	unitLabel: string;
	color: string;
	points: Series;
}

export interface FitStats {
	group: string;
	label: string;
	annualRate: number;
	r2: number;
	n: number;
	startDate: string;
	endDate: string;
}

export interface Derived {
	series: PlottedSeries[];
	yLabel: string;
	notices: string[];
	fit?: FitStats;
	/** Effective rebase date ('YYYY-MM-DD'), if rebasing applies. */
	t0: string | null;
	/** Full [min,max] time extent of plotted series. */
	extent: [number, number] | null;
	/** Series whose metadata is shown in sources (plotted + reference). */
	sources: SeriesMeta[];
}

/**
 * Categorical palette slots, indexed by catalog group order. The actual colors
 * are CSS custom properties (--series-0 … --series-7) defined per theme in
 * routes/layout.css, so a series keeps its hue identity across light/dark.
 */
export const PALETTE = Array.from({ length: 8 }, (_, i) => `var(--series-${i})`);

export function groupColor(group: string): string {
	const i = groups().findIndex((g) => g.group === group);
	return PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
}

export function defaultConfig(): ChartConfig {
	return {
		selectedGroups: ['cpi-all', 'eggs-dozen'],
		seasonal: 'sa',
		scale: 'linear',
		view: null,
		rebase: {
			mode: 'none',
			ref: { kind: 'series', group: 'cpi-all' },
			display: 'atT0'
		},
		t0: null
	};
}

/** Default display for a reference config. */
export function displayFor(ref: RefConfig, seasonal: Seasonal): DisplayMode {
	if (ref.kind === 'series') {
		const kind = variantFor(ref.group, seasonal)?.kind ?? 'index';
		return defaultDisplay(kind);
	}
	return defaultDisplay(ref.kind);
}

function toSeries(data: SeriesData | undefined): Series {
	return data ? data.points.map(([d, v]) => ({ t: dateToT(d), v })) : [];
}

export function seriesFor(
	group: string,
	seasonal: Seasonal,
	data: Record<string, SeriesData>
): { meta: SeriesMeta; series: Series } | undefined {
	const meta = variantFor(group, seasonal);
	if (!meta || !data[meta.id]) return undefined;
	return { meta, series: toSeries(data[meta.id]) };
}

function sharedUnit(series: PlottedSeries[]): string | undefined {
	const units = new Set(series.map((s) => s.unitLabel));
	return units.size === 1 ? [...units][0] : undefined;
}

/** Latest date common to all given series (min of last dates). */
export function autoT0(all: Series[]): string | null {
	const lasts = all.filter((s) => s.length).map((s) => s[s.length - 1].t);
	return lasts.length ? tToDate(Math.min(...lasts)) : null;
}

export function derive(config: ChartConfig, data: Record<string, SeriesData>): Derived {
	const notices: string[] = [];
	const { rebase: rb } = config;

	const base = config.selectedGroups.flatMap((g) => {
		const r = seriesFor(g, config.seasonal, data);
		return r ? [{ group: g, ...r }] : [];
	});
	// Keep catalog order for stable legends.
	const order = groups().map((g) => g.group);
	base.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
	const multiVariant = (group: string) =>
		(groups().find((g) => g.group === group)?.variants.length ?? 1) > 1;

	// Resolve reference.
	let refSeries: { meta: SeriesMeta; series: Series } | undefined;
	if (rb.mode === 'divide' && (rb.ref.kind === 'series' || rb.ref.kind === 'fit')) {
		refSeries = seriesFor(rb.ref.group, config.seasonal, data);
	}
	const t0Str =
		rb.mode === 'none'
			? null
			: (config.t0 ??
				autoT0([...base.map((b) => b.series), ...(refSeries ? [refSeries.series] : [])]));
	const t0 = t0Str ? dateToT(t0Str) : undefined;

	let reference: Reference | undefined;
	let fit: ExpFit | undefined;
	let fitStats: FitStats | undefined;
	if (rb.mode === 'divide') {
		const ref = rb.ref;
		if (ref.kind === 'series') {
			if (refSeries) reference = { kind: 'series', series: refSeries.series };
		} else if (ref.kind === 'fit') {
			if (refSeries) {
				fit = fitExponential(refSeries.series, dateToT(ref.fitStart));
				if (fit) {
					reference = { kind: 'fit', fit };
					fitStats = {
						group: ref.group,
						label: refSeries.meta.label,
						annualRate: fit.annualRate,
						r2: fit.r2,
						n: fit.n,
						startDate: ref.fitStart,
						endDate: tToDate(fit.tEnd)
					};
				} else
					notices.push('Exponential fit needs at least two positive points after the start date.');
			}
		} else if (t0 !== undefined) {
			reference = {
				kind: 'fixedRate',
				anchorT: t0,
				anchorValue: 1,
				rate: ref.ratePct / 100
			};
		}
	}

	let plotted: PlottedSeries[] = [];
	const failed: string[] = [];
	for (const b of base) {
		const label =
			b.meta.label + (multiVariant(b.group) ? (b.meta.seasonal === 'sa' ? ' (SA)' : ' (NSA)') : '');
		let pts: Series = b.series;
		if (rb.mode === 'index') {
			pts = t0 === undefined ? [] : (indexTo100(b.series, t0) ?? []);
			if (!pts.length) failed.push(`${label} (no value at t0)`);
		} else if (rb.mode === 'divide') {
			if (!reference) pts = [];
			else {
				pts = divideBy(b.series, reference, rb.display, t0);
				if (!pts.length)
					failed.push(
						`${label} (${rb.display === 'atT0' ? 'reference undefined at t0' : 'no overlap with reference'})`
					);
			}
		}
		plotted.push({
			id: b.meta.id,
			group: b.group,
			label,
			unitLabel: b.meta.unitLabel,
			color: groupColor(b.group),
			points: pts
		});
	}
	if (failed.length) notices.push(`Could not rebase: ${failed.join('; ')}.`);
	plotted = plotted.filter((s) => s.points.length > 0);

	if (config.scale === 'log') {
		const dropped: string[] = [];
		plotted = plotted
			.map((s) => {
				const pts = s.points.filter((p) => p.v > 0);
				if (pts.length < s.points.length) dropped.push(s.label);
				return { ...s, points: pts };
			})
			.filter((s) => s.points.length > 0);
		if (dropped.length)
			notices.push(`Non-positive values hidden on log scale: ${dropped.join(', ')}.`);
	}

	// Y label.
	let yLabel: string;
	const unit = sharedUnit(plotted);
	if (rb.mode === 'index') yLabel = 'Index (t0 = 100)';
	else if (rb.mode === 'divide') {
		const refName =
			rb.ref.kind === 'series'
				? (refSeries?.meta.label ?? 'reference')
				: rb.ref.kind === 'fit'
					? `${refSeries?.meta.label ?? 'series'} trend`
					: `${rb.ref.ratePct}%/yr growth`;
		yLabel =
			rb.display === 'atT0' && t0Str
				? `In ${t0Str.slice(0, 4)} terms (÷ ${refName})`
				: `Ratio (÷ ${refName})`;
	} else yLabel = unit ?? 'Mixed units';

	let extent: [number, number] | null = null;
	for (const s of plotted) {
		if (!s.points.length) continue;
		const a = s.points[0].t;
		const z = s.points[s.points.length - 1].t;
		extent = extent ? [Math.min(extent[0], a), Math.max(extent[1], z)] : [a, z];
	}

	const sources: SeriesMeta[] = plotted.map((s) => getMeta(s.id)!);
	if (refSeries && !sources.some((m) => m.id === refSeries.meta.id)) sources.push(refSeries.meta);

	return { series: plotted, yLabel, notices, fit: fitStats, t0: t0Str, extent, sources };
}
