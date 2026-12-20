/* Download all catalog series and write normalized JSON to static/data/. Run: pnpm data:fetch */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog } from '../src/lib/series/catalog';
import type { Point, SeriesData, SeriesIndex } from '../src/lib/series/types';
import { parseBigMacCsv, parseFredCsv } from './lib/parse';

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../static/data');
const BIG_MAC_URL =
	'https://raw.githubusercontent.com/TheEconomist/big-mac-data/master/output-data/big-mac-raw-index.csv';
const today = new Date().toISOString().slice(0, 10);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function download(url: string): Promise<string> {
	let lastErr: unknown;
	for (let attempt = 1; attempt <= 3; attempt++) {
		try {
			const res = await fetch(url);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			return await res.text();
		} catch (e) {
			lastErr = e;
			if (attempt < 3) await sleep(1000 * attempt);
		}
	}
	throw new Error(`Download failed after 3 attempts (${url}): ${String(lastErr)}`);
}

async function fetchPoints(source: string, sourceId: string): Promise<Point[]> {
	if (source === 'FRED') {
		const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${sourceId}`;
		// A bot-blocked response comes back as an HTML 200/403; the parser rejects it, so retry that too.
		let lastErr: unknown;
		for (let attempt = 1; attempt <= 3; attempt++) {
			try {
				return parseFredCsv(await download(url), sourceId);
			} catch (e) {
				lastErr = e;
				await sleep(2000 * attempt);
			}
		}
		throw lastErr;
	}
	return parseBigMacCsv(await download(BIG_MAC_URL));
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });
	const index: SeriesIndex = { updated: today, series: {} };
	const failures: string[] = [];

	for (const meta of catalog) {
		try {
			const points = await fetchPoints(meta.source, meta.source === 'FRED' ? meta.sourceId : '');
			if (points.length === 0) throw new Error('no data points');
			const data: SeriesData = { id: meta.id, updated: today, points };
			const body =
				`{"id":${JSON.stringify(data.id)},"updated":${JSON.stringify(data.updated)},"points":[\n` +
				points.map((p) => JSON.stringify(p)).join(',\n') +
				`\n]}\n`;
			await writeFile(path.join(OUT_DIR, `${meta.id}.json`), body);
			index.series[meta.id] = {
				first: points[0][0],
				last: points[points.length - 1][0],
				count: points.length
			};
			console.log(`ok   ${meta.id} (${meta.sourceId}): ${points.length} points`);
		} catch (e) {
			failures.push(meta.id);
			console.error(
				`FAIL ${meta.id} (${meta.sourceId}): ${e instanceof Error ? e.message : String(e)}`
			);
		}
	}

	// Only write the index if everything succeeded, so a partial run can't claim stale series.
	if (failures.length === 0) {
		await writeFile(path.join(OUT_DIR, 'index.json'), JSON.stringify(index, null, '\t') + '\n');
	} else {
		console.error(
			`\n${failures.length} series failed: ${failures.join(', ')} (index.json not written)`
		);
		process.exit(1);
	}
}

await main();
