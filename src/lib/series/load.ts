import type { SeriesData } from './types';

type Fetch = typeof fetch;

/** Load series JSON from /data/<id>.json using SvelteKit's provided fetch. */
export async function loadSeries(
	fetchFn: Fetch,
	ids: string[]
): Promise<Record<string, SeriesData>> {
	const entries = await Promise.all(
		ids.map(async (id) => {
			const res = await fetchFn(`/data/${id}.json`);
			if (!res.ok) throw new Error(`Failed to load series "${id}": HTTP ${res.status}`);
			return [id, (await res.json()) as SeriesData] as const;
		})
	);
	return Object.fromEntries(entries);
}
