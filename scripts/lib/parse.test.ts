import { describe, expect, it } from 'vitest';
import { normalizePoints, parseBigMacCsv, parseFredCsv } from './parse';

describe('parseFredCsv', () => {
	it('parses rows and drops missing values', () => {
		const csv = 'observation_date,ABC\n2020-01-01,1.5\n2020-02-01,.\n2020-03-01,\n2020-04-01,2\n';
		expect(parseFredCsv(csv, 'ABC')).toEqual([
			['2020-01-01', 1.5],
			['2020-04-01', 2]
		]);
	});
	it('sorts and dedupes', () => {
		const csv = 'observation_date,ABC\r\n2020-02-01,2\r\n2020-01-01,1\r\n2020-02-01,3\r\n';
		expect(parseFredCsv(csv, 'ABC')).toEqual([
			['2020-01-01', 1],
			['2020-02-01', 3]
		]);
	});
	it('rejects an unexpected header (e.g. an HTML error page)', () => {
		expect(() => parseFredCsv('<HTML>Access Denied</HTML>', 'ABC')).toThrow(/header/);
		expect(() => parseFredCsv('observation_date,XYZ\n2020-01-01,1', 'ABC')).toThrow(/header/);
	});
	it('rejects garbage values', () => {
		expect(() => parseFredCsv('observation_date,ABC\n2020-01-01,abc', 'ABC')).toThrow(/Bad value/);
	});
});

describe('parseBigMacCsv', () => {
	const csv = [
		'date,iso_a3,currency_code,name,local_price,dollar_ex,dollar_price',
		'2000-04-01,ARG,ARS,Argentina,2.5,1,2.5',
		'2000-04-01,USA,USD,United States,2.24,1,2.24',
		'2000-07-01,USA,USD,United States,2.51,1,2.51',
		'2001-04-01,USA,USD,United States,,1,'
	].join('\n');
	it('keeps only USA rows with a price', () => {
		expect(parseBigMacCsv(csv)).toEqual([
			['2000-04-01', 2.24],
			['2000-07-01', 2.51]
		]);
	});
	it('throws on missing columns', () => {
		expect(() => parseBigMacCsv('a,b\n1,2')).toThrow(/missing column/);
	});
});

describe('normalizePoints', () => {
	it('drops NaN', () => {
		expect(normalizePoints([['2020-01-01', NaN]])).toEqual([]);
	});
});
