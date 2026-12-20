import { yearsBetween } from './time';
import type { Series } from './types';

export interface ExpFit {
	/** Fitted value at t0. */
	a: number;
	/** Continuous growth rate per year (ln units). */
	b: number;
	/** Fit origin (startT). */
	t0: number;
	/** Time of the last point of the series. */
	tEnd: number;
	/** e^b - 1 */
	annualRate: number;
	/** R² on log values. */
	r2: number;
	/** Number of points used. */
	n: number;
}

/**
 * Least-squares fit of ln(v) = ln(a) + b·years(startT→t) over points with
 * t >= startT through the last point of the series. v <= 0 is ignored.
 */
export function fitExponential(series: Series, startT: number): ExpFit | undefined {
	const xs: number[] = [];
	const ys: number[] = [];
	for (const p of series) {
		if (p.t >= startT && p.v > 0) {
			xs.push(yearsBetween(startT, p.t));
			ys.push(Math.log(p.v));
		}
	}
	const n = xs.length;
	if (n < 2) return undefined;
	const mx = xs.reduce((s, x) => s + x, 0) / n;
	const my = ys.reduce((s, y) => s + y, 0) / n;
	let sxx = 0;
	let sxy = 0;
	let syy = 0;
	for (let i = 0; i < n; i++) {
		const dx = xs[i] - mx;
		const dy = ys[i] - my;
		sxx += dx * dx;
		sxy += dx * dy;
		syy += dy * dy;
	}
	if (sxx === 0) return undefined; // all points at the same time
	const b = sxy / sxx;
	const lnA = my - b * mx;
	const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
	return {
		a: Math.exp(lnA),
		b,
		t0: startT,
		tEnd: series[series.length - 1].t,
		annualRate: Math.exp(b) - 1,
		r2,
		n
	};
}

/** a·e^(b·years(t0→t)); defined for any t (extrapolates). */
export function evalFit(fit: ExpFit, t: number): number {
	return fit.a * Math.exp(fit.b * yearsBetween(fit.t0, t));
}
