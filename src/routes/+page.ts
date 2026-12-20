import { catalog } from '../lib/series/catalog';
import { loadSeries } from '../lib/series/load';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({
	series: await loadSeries(
		fetch,
		catalog.map((m) => m.id)
	)
});
