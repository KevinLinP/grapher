import { describe, expect, it } from 'vitest';
import { fmtTick } from './format';

describe('fmtTick', () => {
	it('compacts >= 1000 with k/M/B', () => {
		const c: [number, string][] = [
			[1000, '1k'],
			[2000, '2k'],
			[5000, '5k'],
			[10000, '10k'],
			[50000, '50k'],
			[100000, '100k'],
			[1500, '1.5k'],
			[1e6, '1M'],
			[2.5e6, '2.5M'],
			[1e9, '1B']
		];
		for (const [v, s] of c) expect(fmtTick(v), String(v)).toBe(s);
	});
	it('keeps values below 1000 plain', () => {
		expect(fmtTick(1)).toBe('1');
		expect(fmtTick(20)).toBe('20');
		expect(fmtTick(500)).toBe('500');
		expect(fmtTick(999)).toBe('999');
		expect(fmtTick(2.5)).toBe('2.5');
	});
	it('uses needed decimals, no trailing zeros', () => {
		expect(fmtTick(0.5)).toBe('0.5');
		expect(fmtTick(0.25)).toBe('0.25');
		expect(fmtTick(0.02)).toBe('0.02');
		expect(fmtTick(0.005)).toBe('0.005');
		expect(fmtTick(0)).toBe('0');
	});
	it('handles negatives and never emits G', () => {
		expect(fmtTick(-50000)).toBe('-50k');
		expect(fmtTick(3e9)).not.toMatch(/G/);
	});
});
