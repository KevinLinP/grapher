import type { Series } from './types';

/**
 * Value of the series at time t. Exact matches return the stored value;
 * between points interpolates geometrically (linear in log space) when both
 * neighbours are > 0, else linearly. Outside the series range: undefined.
 */
export function valueAt(series: Series, t: number): number | undefined {
	const n = series.length;
	if (n === 0 || Number.isNaN(t) || t < series[0].t || t > series[n - 1].t) return undefined;
	// first index with series[i].t >= t
	let lo = 0;
	let hi = n - 1;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (series[mid].t < t) lo = mid + 1;
		else hi = mid;
	}
	const right = series[lo];
	if (right.t === t) return right.v;
	const left = series[lo - 1];
	const f = (t - left.t) / (right.t - left.t);
	if (left.v > 0 && right.v > 0) {
		return Math.exp(Math.log(left.v) + f * (Math.log(right.v) - Math.log(left.v)));
	}
	return left.v + f * (right.v - left.v);
}
