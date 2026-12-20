/** A single observation. `t` is UTC epoch milliseconds. */
export interface TimePoint {
	t: number;
	v: number;
}

/** Observations sorted ascending by `t`. */
export type Series = TimePoint[];
