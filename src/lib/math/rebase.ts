import { valueAt } from './interpolate';
import { referenceAt, type Reference } from './reference';
import type { Series } from './types';

export type DisplayMode = 'ratio' | 'atT0';

/** v(t)/v(t0)·100. Undefined if t0 is outside the series or v(t0) <= 0. */
export function indexTo100(series: Series, t0: number): Series | undefined {
	const base = valueAt(series, t0);
	if (base === undefined || !(base > 0)) return undefined;
	return series.map((p) => ({ t: p.t, v: (p.v / base) * 100 }));
}

/**
 * Divide a series by a reference. Points where the reference is undefined or
 * <= 0 are dropped. 'ratio' returns v/ref; 'atT0' multiplies by ref(t0) so
 * values read in t0 terms (e.g. "2024 dollars"). 'atT0' requires t0; if t0 is
 * missing or ref(t0) is undefined/<= 0, an empty series is returned and the
 * caller should show a message.
 */
export function divideBy(
	series: Series,
	ref: Reference,
	display: DisplayMode,
	t0?: number
): Series {
	let scale = 1;
	if (display === 'atT0') {
		const r0 = t0 === undefined ? undefined : referenceAt(ref, t0);
		if (r0 === undefined || !(r0 > 0)) return [];
		scale = r0;
	}
	const out: Series = [];
	for (const p of series) {
		const r = referenceAt(ref, p.t);
		if (r === undefined || !(r > 0)) continue;
		out.push({ t: p.t, v: (p.v / r) * scale });
	}
	return out;
}

/** 'ratio' for price references (e.g. Big Mac), 'atT0' otherwise. */
export function defaultDisplay(refKind: 'index' | 'price' | 'fit' | 'fixedRate'): DisplayMode {
	return refKind === 'price' ? 'ratio' : 'atT0';
}

export type RebaseConfig =
	| { mode: 'none' }
	| { mode: 'index'; t0: number }
	| { mode: 'divide'; ref: Reference; display: DisplayMode; t0?: number };

/** Apply a rebase config. 'index' returns an empty series if undefined. */
export function rebase(series: Series, config: RebaseConfig): Series {
	switch (config.mode) {
		case 'none':
			return series;
		case 'index':
			return indexTo100(series, config.t0) ?? [];
		case 'divide':
			return divideBy(series, config.ref, config.display, config.t0);
	}
}
