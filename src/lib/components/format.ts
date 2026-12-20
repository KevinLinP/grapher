import { format } from 'd3';

const tickFmt = format(',.6~g');
const siFmt = format('.3~s');

/** Axis tick label. */
export function fmtTick(v: number): string {
	return Math.abs(v) >= 1e5 ? siFmt(v) : tickFmt(v);
}

/** Tooltip value: thousands separators when large, 2–4 sig. decimals when small. */
export function fmtValue(v: number): string {
	const a = Math.abs(v);
	if (a >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
	if (a >= 100) return v.toLocaleString('en-US', { maximumFractionDigits: 1 });
	if (a >= 1)
		return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	if (a === 0) return '0';
	return v.toPrecision(3);
}

/** Chart margins shared so the navigator aligns with the main chart. */
export const MARGIN = { top: 30, right: 16, bottom: 26, left: 60 };
