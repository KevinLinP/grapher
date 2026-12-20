import { evalFit, type ExpFit } from './fit';
import { fixedRateCurve } from './fixedRate';
import { valueAt } from './interpolate';
import type { Series } from './types';

export type Reference =
	| { kind: 'series'; series: Series }
	| { kind: 'fit'; fit: ExpFit }
	| { kind: 'fixedRate'; anchorT: number; anchorValue: number; rate: number };

/** Reference value at t; undefined where a series reference has no data. */
export function referenceAt(ref: Reference, t: number): number | undefined {
	switch (ref.kind) {
		case 'series':
			return valueAt(ref.series, t);
		case 'fit':
			return evalFit(ref.fit, t);
		case 'fixedRate':
			return fixedRateCurve(ref)(t);
	}
}
