import type { Series } from './types';

export const MS_PER_DAY = 86_400_000;
export const DAYS_PER_YEAR = 365.2425;
export const MS_PER_YEAR = MS_PER_DAY * DAYS_PER_YEAR;

/** Parse 'YYYY-MM-DD' as a UTC epoch ms. */
export function dateToT(date: string): number {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
	if (!m) throw new Error(`Invalid date: ${date}`);
	const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
	if (Number.isNaN(t)) throw new Error(`Invalid date: ${date}`);
	return t;
}

/** Format a UTC epoch ms as 'YYYY-MM-DD'. */
export function tToDate(t: number): string {
	return new Date(t).toISOString().slice(0, 10);
}

/** Years (365.2425-day) from t0 to t1; negative if t1 < t0. */
export function yearsBetween(t0: number, t1: number): number {
	return (t1 - t0) / MS_PER_YEAR;
}

/** Build a Series from [date, value] pairs (sorted ascending by time). */
export function fromPoints(points: [string, number][]): Series {
	return points.map(([d, v]) => ({ t: dateToT(d), v })).sort((a, b) => a.t - b.t);
}
