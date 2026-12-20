import { describe, expect, it } from 'vitest';
import {
	dateToT,
	tToDate,
	yearsBetween,
	fromPoints,
	valueAt,
	fitExponential,
	evalFit,
	fixedRateCurve,
	referenceAt,
	indexTo100,
	divideBy,
	defaultDisplay,
	rebase,
	type Reference,
	type Series
} from './index';

function monthly(start: string, months: number, f: (years: number) => number): Series {
	const t0 = dateToT(start);
	const out: Series = [];
	const d = new Date(t0);
	for (let i = 0; i < months; i++) {
		const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1);
		out.push({ t, v: f(yearsBetween(t0, t)) });
	}
	return out;
}

describe('time', () => {
	it('round-trips dates', () => {
		for (const d of ['1970-01-01', '2024-02-29', '1999-12-31']) expect(tToDate(dateToT(d))).toBe(d);
		expect(dateToT('1970-01-02')).toBe(86_400_000);
	});
	it('yearsBetween over a known span', () => {
		expect(yearsBetween(dateToT('2000-01-01'), dateToT('2400-01-01'))).toBeCloseTo(400, 6);
		expect(yearsBetween(dateToT('2001-01-01'), dateToT('2000-01-01'))).toBeLessThan(0);
	});
	it('fromPoints builds a sorted series', () => {
		const s = fromPoints([
			['2020-02-01', 2],
			['2020-01-01', 1]
		]);
		expect(s.map((p) => p.v)).toEqual([1, 2]);
	});
	it('rejects bad dates', () => {
		expect(() => dateToT('nope')).toThrow();
	});
});

describe('valueAt', () => {
	const s = fromPoints([
		['2020-01-01', 100],
		['2021-01-01', 400]
	]);
	it('exact hits', () => {
		expect(valueAt(s, s[0].t)).toBe(100);
		expect(valueAt(s, s[1].t)).toBe(400);
	});
	it('geometric midpoint', () => {
		expect(valueAt(s, (s[0].t + s[1].t) / 2)).toBeCloseTo(200, 9);
	});
	it('outside range is undefined', () => {
		expect(valueAt(s, s[0].t - 1)).toBeUndefined();
		expect(valueAt(s, s[1].t + 1)).toBeUndefined();
		expect(valueAt([], 0)).toBeUndefined();
	});
	it('single-point series', () => {
		const one = [{ t: 5, v: 3 }];
		expect(valueAt(one, 5)).toBe(3);
		expect(valueAt(one, 6)).toBeUndefined();
	});
	it('non-positive values fall back to linear', () => {
		const z = [
			{ t: 0, v: 0 },
			{ t: 10, v: 10 }
		];
		expect(valueAt(z, 5)).toBe(5);
		const neg = [
			{ t: 0, v: -10 },
			{ t: 10, v: 10 }
		];
		expect(valueAt(neg, 5)).toBe(0);
	});
	it('finds the right segment in longer series', () => {
		const long = Array.from({ length: 100 }, (_, i) => ({ t: i, v: i + 1 }));
		expect(valueAt(long, 42)).toBe(43);
		expect(valueAt(long, 42.5)).toBeCloseTo(Math.sqrt(43 * 44), 9);
	});
});

describe('fitExponential', () => {
	for (const rate of [0.03, -0.02]) {
		const f = (y: number) => 50 * Math.pow(1 + rate, y);
		it(`recovers ${rate * 100}%/yr noiseless`, () => {
			const s = monthly('2000-01-01', 240, f);
			const fit = fitExponential(s, s[0].t)!;
			expect(fit.annualRate).toBeCloseTo(rate, 9);
			expect(fit.r2).toBeCloseTo(1, 9);
			expect(fit.a).toBeCloseTo(50, 6);
			expect(fit.n).toBe(240);
		});
		it(`recovers ${rate * 100}%/yr with small noise`, () => {
			const s = monthly('2000-01-01', 240, (y) => f(y) * (1 + 0.005 * Math.sin(y * 37)));
			const fit = fitExponential(s, s[0].t)!;
			expect(fit.annualRate).toBeCloseTo(rate, 3);
			expect(fit.r2).toBeGreaterThan(0.99);
			expect(fit.r2).toBeLessThan(1);
		});
	}
	it('respects startT and ends at the last point', () => {
		// 10%/yr for first 10y, then 3%/yr
		const s = monthly('2000-01-01', 240, (y) =>
			y < 10 ? Math.pow(1.1, y) : Math.pow(1.1, 10) * Math.pow(1.03, y - 10)
		);
		const startT = dateToT('2010-01-01');
		const fit = fitExponential(s, startT)!;
		expect(fit.annualRate).toBeCloseTo(0.03, 6);
		expect(fit.t0).toBe(startT);
		expect(fit.tEnd).toBe(s[s.length - 1].t);
		expect(fit.n).toBe(s.filter((p) => p.t >= startT).length);
		expect(evalFit(fit, startT)).toBeCloseTo(s.find((p) => p.t === startT)!.v, 6);
	});
	it('undefined with <2 points', () => {
		expect(fitExponential([], 0)).toBeUndefined();
		expect(fitExponential([{ t: 0, v: 1 }], 0)).toBeUndefined();
		const s = monthly('2000-01-01', 5, () => 1);
		expect(fitExponential(s, s[4].t)).toBeUndefined();
	});
	it('ignores v <= 0', () => {
		const s = monthly('2000-01-01', 60, (y) => Math.pow(1.05, y));
		s[10].v = 0;
		s[20].v = -3;
		const fit = fitExponential(s, s[0].t)!;
		expect(fit.n).toBe(58);
		expect(fit.annualRate).toBeCloseTo(0.05, 9);
		expect(
			fitExponential(
				[
					{ t: 0, v: 0 },
					{ t: 1e10, v: 1 }
				],
				0
			)
		).toBeUndefined();
	});
	it('evalFit extrapolates', () => {
		const s = monthly('2000-01-01', 120, (y) => Math.pow(1.03, y));
		const fit = fitExponential(s, s[0].t)!;
		expect(evalFit(fit, dateToT('2020-01-01'))).toBeCloseTo(
			Math.pow(1.03, yearsBetween(s[0].t, dateToT('2020-01-01'))),
			6
		);
		expect(evalFit(fit, dateToT('1990-01-01'))).toBeLessThan(1);
	});
});

describe('fixedRateCurve', () => {
	const anchorT = dateToT('2000-01-01');
	const c = fixedRateCurve({ anchorT, anchorValue: 10, rate: 0.02 });
	it('anchor value', () => expect(c(anchorT)).toBe(10));
	it('after one year', () => {
		expect(c(anchorT + 365.2425 * 86_400_000)).toBeCloseTo(10.2, 9);
	});
	it('works before the anchor', () => {
		expect(c(anchorT - 365.2425 * 86_400_000)).toBeCloseTo(10 / 1.02, 9);
	});
});

describe('referenceAt', () => {
	const s = fromPoints([
		['2020-01-01', 1],
		['2021-01-01', 2]
	]);
	it('dispatches', () => {
		expect(referenceAt({ kind: 'series', series: s }, s[1].t)).toBe(2);
		expect(referenceAt({ kind: 'series', series: s }, s[1].t + 1)).toBeUndefined();
		expect(referenceAt({ kind: 'fixedRate', anchorT: 0, anchorValue: 7, rate: 0.5 }, 0)).toBe(7);
		const m = monthly('2000-01-01', 24, (y) => Math.exp(0.1 * y));
		const fit = fitExponential(m, m[0].t)!;
		expect(referenceAt({ kind: 'fit', fit }, m[0].t)).toBeCloseTo(1, 9);
	});
});

describe('indexTo100', () => {
	const s = fromPoints([
		['2020-01-01', 50],
		['2021-01-01', 100],
		['2022-01-01', 200]
	]);
	it('100 at t0', () => {
		const r = indexTo100(s, s[1].t)!;
		expect(r.map((p) => p.v)).toEqual([50, 100, 200]);
	});
	it('100 at t0 between points', () => {
		const t0 = (s[0].t + s[1].t) / 2;
		const r = indexTo100(s, t0)!;
		const base = valueAt(s, t0)!;
		expect(valueAt(r, t0)).toBeCloseTo(100, 9);
		expect(r[0].v).toBeCloseTo((50 / base) * 100, 9);
	});
	it('undefined outside range or non-positive base', () => {
		expect(indexTo100(s, s[0].t - 1)).toBeUndefined();
		expect(indexTo100(s, s[2].t + 1)).toBeUndefined();
		expect(indexTo100([{ t: 0, v: 0 }], 0)).toBeUndefined();
	});
});

describe('divideBy', () => {
	const s = monthly('2000-01-01', 36, (y) => 10 * Math.pow(1.05, y));
	it('self-division', () => {
		const ref = { kind: 'series', series: s } as const;
		expect(divideBy(s, ref, 'ratio').every((p) => Math.abs(p.v - 1) < 1e-12)).toBe(true);
		const t0 = s[12].t;
		const out = divideBy(s, ref, 'atT0', t0);
		expect(out).toHaveLength(s.length);
		expect(out.every((p) => Math.abs(p.v - s[12].v) < 1e-9)).toBe(true);
	});
	it('mixed frequencies, drops points outside reference range', () => {
		const annual = fromPoints([
			['2000-07-01', 100],
			['2001-07-01', 110],
			['2002-07-01', 121]
		]);
		const out = divideBy(s, { kind: 'series', series: annual }, 'ratio');
		expect(out.length).toBeGreaterThan(0);
		expect(out.length).toBeLessThan(s.length);
		expect(out[0].t).toBeGreaterThanOrEqual(annual[0].t);
		expect(out[out.length - 1].t).toBeLessThanOrEqual(annual[2].t);
		const mid = out.find((p) => p.t === dateToT('2001-01-01'))!;
		expect(mid.v).toBeCloseTo(s.find((p) => p.t === mid.t)!.v / valueAt(annual, mid.t)!, 12);
	});
	it('fixed rate 0 anchor 1 is identity in ratio mode', () => {
		const out = divideBy(s, { kind: 'fixedRate', anchorT: 0, anchorValue: 1, rate: 0 }, 'ratio');
		expect(out).toEqual(s);
	});
	it('atT0 with fixed-rate reference reads in t0 terms', () => {
		const t0 = s[12].t;
		const ref = { kind: 'fixedRate', anchorT: t0, anchorValue: 1, rate: 0.05 } as const;
		const out = divideBy(s, ref, 'atT0', t0);
		// s grows exactly 5%/yr, so it's flat at s(t0)
		expect(out.every((p) => Math.abs(p.v - s[12].v) < 1e-9)).toBe(true);
	});
	it('atT0 returns empty if t0 missing or ref(t0) undefined', () => {
		const ref = { kind: 'series', series: s } as const;
		expect(divideBy(s, ref, 'atT0')).toEqual([]);
		expect(divideBy(s, ref, 'atT0', dateToT('1990-01-01'))).toEqual([]);
	});
	it('drops points with non-positive reference', () => {
		const ref: Reference = {
			kind: 'series',
			series: [
				{ t: s[0].t, v: 0 },
				{ t: s[35].t, v: 0 }
			]
		};
		expect(divideBy(s, ref, 'ratio')).toEqual([]);
	});
});

describe('defaultDisplay', () => {
	it('maps kinds', () => {
		expect(defaultDisplay('price')).toBe('ratio');
		expect(defaultDisplay('index')).toBe('atT0');
		expect(defaultDisplay('fit')).toBe('atT0');
		expect(defaultDisplay('fixedRate')).toBe('atT0');
	});
});

describe('rebase', () => {
	const s = fromPoints([
		['2020-01-01', 50],
		['2021-01-01', 100]
	]);
	it('dispatches', () => {
		expect(rebase(s, { mode: 'none' })).toBe(s);
		expect(rebase(s, { mode: 'index', t0: s[1].t })[0].v).toBe(50);
		expect(rebase(s, { mode: 'index', t0: 0 })).toEqual([]);
		const ref = { kind: 'series', series: s } as const;
		expect(rebase(s, { mode: 'divide', ref, display: 'ratio' }).map((p) => p.v)).toEqual([1, 1]);
	});
});
