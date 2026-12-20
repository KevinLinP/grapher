import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalog, getMeta, groups, variantFor } from './catalog';

describe('catalog', () => {
	it('has unique kebab-case ids', () => {
		const ids = catalog.map((m) => m.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
	});

	it('has a JSON file in static/data for every id', () => {
		for (const m of catalog)
			expect(existsSync(path.resolve('static/data', `${m.id}.json`)), m.id).toBe(true);
	});

	it('getMeta looks up by id', () => {
		expect(getMeta('cpi-all-sa')?.sourceId).toBe('CPIAUCSL');
		expect(getMeta('nope')).toBeUndefined();
	});

	it('pairs SA/NSA variants in one group', () => {
		const cpi = groups().find((g) => g.group === 'cpi-all');
		expect(cpi?.variants.map((v) => v.seasonal).sort()).toEqual(['nsa', 'sa']);
		for (const g of groups()) {
			const seasons = g.variants.map((v) => v.seasonal);
			expect(new Set(seasons).size).toBe(seasons.length);
		}
	});

	it('groups() keeps catalog order and uniqueness', () => {
		const keys = groups().map((g) => g.group);
		expect(new Set(keys).size).toBe(keys.length);
		expect(keys[0]).toBe(catalog[0].group);
	});

	it('variantFor prefers the requested variant and falls back', () => {
		expect(variantFor('cpi-all', 'sa')?.id).toBe('cpi-all-sa');
		expect(variantFor('cpi-all', 'nsa')?.id).toBe('cpi-all-nsa');
		expect(variantFor('eggs-dozen', 'sa')?.id).toBe('eggs-dozen');
		expect(variantFor('missing', 'sa')).toBeUndefined();
	});
});
