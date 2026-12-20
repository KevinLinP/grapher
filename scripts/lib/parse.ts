import type { Point } from '../../src/lib/series/types';

/** Split one CSV line (handles simple double-quoted fields). */
function splitCsvLine(line: string): string[] {
	const out: string[] = [];
	let cur = '';
	let quoted = false;
	for (let i = 0; i < line.length; i++) {
		const c = line[i];
		if (quoted) {
			if (c === '"' && line[i + 1] === '"') {
				cur += '"';
				i++;
			} else if (c === '"') quoted = false;
			else cur += c;
		} else if (c === '"') quoted = true;
		else if (c === ',') {
			out.push(cur);
			cur = '';
		} else cur += c;
	}
	out.push(cur);
	return out;
}

function csvRows(text: string): string[][] {
	return text
		.replace(/^\uFEFF/, '')
		.split(/\r?\n/)
		.filter((l) => l.trim() !== '')
		.map(splitCsvLine);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Sort ascending, dedupe dates (last one wins), drop non-finite values. */
export function normalizePoints(points: Point[]): Point[] {
	const map = new Map<string, number>();
	for (const [d, v] of points) if (Number.isFinite(v)) map.set(d, v);
	return [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

/** Parse a FRED fredgraph.csv: `observation_date,<ID>` then `YYYY-MM-DD,value`. */
export function parseFredCsv(text: string, id: string): Point[] {
	const rows = csvRows(text);
	const header = rows.shift();
	if (!header || header[0] !== 'observation_date' || header[1] !== id)
		throw new Error(
			`Unexpected FRED header for ${id}: ${JSON.stringify(header ?? null)} (got ${text.slice(0, 80).replace(/\s+/g, ' ')})`
		);
	const points: Point[] = [];
	for (const [date, raw] of rows) {
		if (!DATE_RE.test(date)) throw new Error(`Bad date "${date}" in ${id}`);
		const s = (raw ?? '').trim();
		if (s === '' || s === '.') continue;
		const v = Number(s);
		if (!Number.isFinite(v)) throw new Error(`Bad value "${s}" on ${date} in ${id}`);
		points.push([date, v]);
	}
	return normalizePoints(points);
}

/** Parse The Economist's big-mac-raw-index.csv, keeping the given country (default USA). */
export function parseBigMacCsv(text: string, iso = 'USA'): Point[] {
	const rows = csvRows(text);
	const header = rows.shift();
	if (!header) throw new Error('Empty Big Mac CSV');
	const col = (name: string) => {
		const i = header.indexOf(name);
		if (i < 0) throw new Error(`Big Mac CSV missing column "${name}"`);
		return i;
	};
	const iDate = col('date');
	const iIso = col('iso_a3');
	const iPrice = col('dollar_price');
	const points: Point[] = [];
	for (const r of rows) {
		if (r[iIso] !== iso) continue;
		const s = (r[iPrice] ?? '').trim();
		if (s === '') continue;
		points.push([r[iDate], Number(s)]);
	}
	return normalizePoints(points);
}
