import { readFileSync } from 'node:fs';
import path from 'node:path';
import { catalog } from '../series/catalog';
import type { SeriesData } from '../series/types';

/** Real series JSON from static/data, for tests. */
export function loadAllSeries(): Record<string, SeriesData> {
	return Object.fromEntries(
		catalog.map((m) => [
			m.id,
			JSON.parse(readFileSync(path.resolve('static/data', `${m.id}.json`), 'utf8')) as SeriesData
		])
	);
}
