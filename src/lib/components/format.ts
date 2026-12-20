const trim = (n: number, d: number) => {
	const t = n.toFixed(d);
	return t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t;
};

/**
 * Axis tick label, one rule for all scales: >= 1,000 compact (1k, 50k, 1M, 1B),
 * < 1,000 plain, small values with just enough decimals and no trailing zeros.
 */
export function fmtTick(v: number): string {
	if (!isFinite(v)) return '';
	const a = Math.abs(v);
	if (a === 0) return '0';
	const sign = v < 0 ? '-' : '';
	if (a >= 1000) {
		const units: [number, string][] = [
			[1e12, 'T'],
			[1e9, 'B'],
			[1e6, 'M'],
			[1e3, 'k']
		];
		for (const [f, u] of units) if (a >= f * 0.9995) return sign + trim(a / f, 2) + u;
	}
	if (a >= 1) return sign + trim(a, 2);
	const d = Math.min(8, Math.max(2, Math.ceil(-Math.log10(a)) + 1));
	return sign + trim(a, d);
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
