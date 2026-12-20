export type Point = [date: string, value: number]; // date = 'YYYY-MM-DD'

export interface SeriesData {
	id: string;
	/** ISO date the data was fetched. */
	updated: string;
	/** Sorted ascending by date, no NaN. */
	points: Point[];
}

export type Frequency = 'monthly' | 'semiannual' | 'annual' | 'irregular';
export type Seasonal = 'sa' | 'nsa';

export interface SeriesMeta {
	/** Our id, kebab-case, also the JSON filename. */
	id: string;
	/** e.g. 'CPI-U: All items' */
	label: string;
	category: 'Inflation' | 'Prices' | 'Income';
	/** Index-like vs. a dollar amount. */
	kind: 'index' | 'price';
	/** e.g. 'Index 1982–84=100', 'USD per dozen' */
	unitLabel: string;
	frequency: Frequency;
	seasonal: Seasonal;
	/** SA/NSA variants of the same concept share a group key. */
	group: string;
	source: 'FRED' | 'The Economist';
	/** Originating agency credited in the sources line. */
	agency: string;
	/** e.g. 'CPIAUCSL' */
	sourceId: string;
	/** Human page, e.g. https://fred.stlouisfed.org/series/CPIAUCSL */
	sourceUrl: string;
	notes?: string;
}

export interface SeriesIndexEntry {
	first: string;
	last: string;
	count: number;
}

export interface SeriesIndex {
	updated: string;
	series: Record<string, SeriesIndexEntry>;
}
