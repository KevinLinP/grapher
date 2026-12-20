import { describe, expect, it } from 'vitest';
import { dateToT, valueAt } from '../math';
import { defaultConfig, derive, displayFor, type ChartConfig } from './derive';
import { loadAllSeries } from './testdata';

const data = loadAllSeries();

function cfg(over: Partial<ChartConfig> = {}): ChartConfig {
	return { ...defaultConfig(), ...over };
}

describe('derive', () => {
	it('picks SA variants by default, NSA on request, and falls back for single-variant groups', () => {
		expect(derive(cfg(), data).series.map((s) => s.id)).toEqual(['cpi-all-sa', 'eggs-dozen']);
		expect(derive(cfg({ seasonal: 'nsa' }), data).series.map((s) => s.id)).toEqual([
			'cpi-all-nsa',
			'eggs-dozen'
		]);
	});

	it('uses shared unit label, else "Mixed units"', () => {
		expect(derive(cfg({ selectedGroups: ['cpi-all', 'cpi-food'] }), data).yLabel).toBe(
			'Index 1982–84=100'
		);
		expect(derive(cfg(), data).yLabel).toBe('Mixed units');
	});

	it('assigns stable colors per group', () => {
		const a = derive(cfg({ selectedGroups: ['cpi-all', 'eggs-dozen'] }), data).series;
		const b = derive(cfg({ selectedGroups: ['eggs-dozen'] }), data).series;
		expect(b[0].color).toBe(a[1].color);
	});

	it('index mode yields 100 at t0', () => {
		const d = derive(
			cfg({
				t0: '2000-01-01',
				rebase: { mode: 'index', ref: { kind: 'series', group: 'cpi-all' }, display: 'atT0' }
			}),
			data
		);
		expect(d.yLabel).toBe('Index (t0 = 100)');
		for (const s of d.series) expect(valueAt(s.points, dateToT('2000-01-01'))).toBeCloseTo(100, 6);
	});

	it('divide by series: ratio vs t0 terms and display defaults', () => {
		const base = cfg({
			selectedGroups: ['eggs-dozen'],
			t0: '2020-01-01',
			rebase: { mode: 'divide', ref: { kind: 'series', group: 'big-mac-us' }, display: 'ratio' }
		});
		const ratio = derive(base, data);
		const bm = data['big-mac-us'].points;
		const egg = data['eggs-dozen'].points.find((p) => p[0] >= '2010-01-01')!;
		const pt = ratio.series[0].points.find((p) => p.t === dateToT(egg[0]));
		expect(pt).toBeDefined();
		expect(bm.length).toBeGreaterThan(0);
		expect(displayFor({ kind: 'series', group: 'big-mac-us' }, 'sa')).toBe('ratio');
		expect(displayFor({ kind: 'series', group: 'cpi-all' }, 'sa')).toBe('atT0');
		expect(displayFor({ kind: 'fit', group: 'cpi-all', fitStart: '2000-01-01' }, 'sa')).toBe(
			'atT0'
		);
		expect(displayFor({ kind: 'fixedRate', ratePct: 2 }, 'sa')).toBe('atT0');
		const t0 = derive(
			{
				...base,
				rebase: { ...base.rebase, ref: { kind: 'series', group: 'cpi-all' }, display: 'atT0' }
			},
			data
		);
		expect(t0.yLabel).toContain('2020 terms');
		// In 2020 terms the CPI-deflated value equals the nominal one at t0.
		const eggs = data['eggs-dozen'].points.find((p) => p[0] === '2020-01-01')!;
		const v = t0.series[0].points.find((p) => p.t === dateToT('2020-01-01'))!;
		expect(v.v).toBeCloseTo(eggs[1], 6);
	});

	it('divide by exponential fit reports stats', () => {
		const d = derive(
			cfg({
				selectedGroups: ['cpi-all'],
				t0: '2010-01-01',
				rebase: {
					mode: 'divide',
					ref: { kind: 'fit', group: 'cpi-all', fitStart: '2000-01-01' },
					display: 'atT0'
				}
			}),
			data
		);
		expect(d.fit?.annualRate).toBeGreaterThan(0.01);
		expect(d.fit?.annualRate).toBeLessThan(0.05);
		expect(d.fit?.r2).toBeGreaterThan(0.9);
		expect(d.series).toHaveLength(1);
	});

	it('divide by fixed rate is 1 at t0 for ratio display', () => {
		const d = derive(
			cfg({
				selectedGroups: ['cpi-all'],
				t0: '2000-01-01',
				rebase: { mode: 'divide', ref: { kind: 'fixedRate', ratePct: 2 }, display: 'ratio' }
			}),
			data
		);
		const raw = data['cpi-all-sa'].points.find((p) => p[0] === '2000-01-01')![1];
		expect(valueAt(d.series[0].points, dateToT('2000-01-01'))).toBeCloseTo(raw, 6);
		expect(d.yLabel).toContain('2%/yr');
	});

	it('reports a notice for series that cannot be rebased', () => {
		const d = derive(
			cfg({
				selectedGroups: ['cpi-all', 'big-mac-us'],
				t0: '1960-01-01',
				rebase: { mode: 'index', ref: { kind: 'series', group: 'cpi-all' }, display: 'atT0' }
			}),
			data
		);
		expect(d.series.map((s) => s.group)).toEqual(['cpi-all']);
		expect(d.notices.join(' ')).toMatch(/Could not rebase.*Big Mac/);
	});

	it('filters non-positive values on log scale with a notice', () => {
		const d = derive(
			cfg({
				selectedGroups: ['cpi-all'],
				scale: 'log',
				t0: '2000-01-01',
				rebase: { mode: 'divide', ref: { kind: 'fixedRate', ratePct: 2 }, display: 'ratio' }
			}),
			{
				...data,
				'cpi-all-sa': {
					...data['cpi-all-sa'],
					points: [
						['1999-01-01', -1],
						['2000-01-01', 2],
						['2001-01-01', 3]
					]
				}
			}
		);
		expect(d.series[0].points.every((p) => p.v > 0)).toBe(true);
		expect(d.notices.join(' ')).toMatch(/log scale/);
	});

	it('includes the reference series in sources even when not plotted', () => {
		const d = derive(
			cfg({
				selectedGroups: ['eggs-dozen'],
				t0: '2020-01-01',
				rebase: { mode: 'divide', ref: { kind: 'series', group: 'big-mac-us' }, display: 'ratio' }
			}),
			data
		);
		expect(d.sources.map((s) => s.id)).toContain('big-mac-us');
	});
});
