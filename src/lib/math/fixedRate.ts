import { yearsBetween } from './time';

export interface FixedRateParams {
	anchorT: number;
	anchorValue: number;
	/** Annual rate, e.g. 0.02 for 2%. */
	rate: number;
}

/** anchorValue·(1+rate)^years(anchorT→t) */
export function fixedRateCurve({
	anchorT,
	anchorValue,
	rate
}: FixedRateParams): (t: number) => number {
	return (t) => anchorValue * Math.pow(1 + rate, yearsBetween(anchorT, t));
}
