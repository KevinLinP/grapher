import type { Seasonal, SeriesMeta } from './types';

const fred = (id: string) => `https://fred.stlouisfed.org/series/${id}`;

const CPI_UNIT = 'Index 1982–84=100';

export const catalog: SeriesMeta[] = [
	{
		id: 'cpi-all-sa',
		label: 'CPI-U: All items',
		category: 'Inflation',
		kind: 'index',
		unitLabel: CPI_UNIT,
		frequency: 'monthly',
		seasonal: 'sa',
		group: 'cpi-all',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'CPIAUCSL',
		sourceUrl: fred('CPIAUCSL')
	},
	{
		id: 'cpi-all-nsa',
		label: 'CPI-U: All items',
		category: 'Inflation',
		kind: 'index',
		unitLabel: CPI_UNIT,
		frequency: 'monthly',
		seasonal: 'nsa',
		group: 'cpi-all',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'CPIAUCNS',
		sourceUrl: fred('CPIAUCNS')
	},
	{
		id: 'cpi-food-sa',
		label: 'CPI-U: Food',
		category: 'Inflation',
		kind: 'index',
		unitLabel: CPI_UNIT,
		frequency: 'monthly',
		seasonal: 'sa',
		group: 'cpi-food',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'CPIUFDSL',
		sourceUrl: fred('CPIUFDSL')
	},
	{
		id: 'cpi-food-nsa',
		label: 'CPI-U: Food',
		category: 'Inflation',
		kind: 'index',
		unitLabel: CPI_UNIT,
		frequency: 'monthly',
		seasonal: 'nsa',
		group: 'cpi-food',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'CPIUFDNS',
		sourceUrl: fred('CPIUFDNS')
	},
	{
		id: 'cpi-shelter-sa',
		label: 'CPI-U: Shelter',
		category: 'Inflation',
		kind: 'index',
		unitLabel: CPI_UNIT,
		frequency: 'monthly',
		seasonal: 'sa',
		group: 'cpi-shelter',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'CUSR0000SAH1',
		sourceUrl: fred('CUSR0000SAH1')
	},
	{
		id: 'cpi-shelter-nsa',
		label: 'CPI-U: Shelter',
		category: 'Inflation',
		kind: 'index',
		unitLabel: CPI_UNIT,
		frequency: 'monthly',
		seasonal: 'nsa',
		group: 'cpi-shelter',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'CUUR0000SAH1',
		sourceUrl: fred('CUUR0000SAH1')
	},
	{
		id: 'eggs-dozen',
		label: 'Eggs, grade A large',
		category: 'Prices',
		kind: 'price',
		unitLabel: 'USD per dozen',
		frequency: 'monthly',
		seasonal: 'nsa',
		group: 'eggs-dozen',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'APU0000708111',
		sourceUrl: fred('APU0000708111'),
		notes: 'U.S. city average retail price.'
	},
	{
		id: 'gasoline-gallon',
		label: 'Gasoline, unleaded regular',
		category: 'Prices',
		kind: 'price',
		unitLabel: 'USD per gallon',
		frequency: 'monthly',
		seasonal: 'nsa',
		group: 'gasoline-gallon',
		source: 'FRED',
		agency: 'U.S. Bureau of Labor Statistics',
		sourceId: 'APU000074714',
		sourceUrl: fred('APU000074714'),
		notes: 'U.S. city average retail price.'
	},
	{
		id: 'big-mac-us',
		label: 'Big Mac, United States',
		category: 'Prices',
		kind: 'price',
		unitLabel: 'USD per burger',
		frequency: 'irregular',
		seasonal: 'nsa',
		group: 'big-mac-us',
		source: 'The Economist',
		agency: 'The Economist',
		sourceId: 'big-mac-raw-index (USA)',
		sourceUrl: 'https://github.com/TheEconomist/big-mac-data',
		notes: 'Roughly semiannual observations from The Economist’s Big Mac index.'
	},
	{
		id: 'median-income-nominal',
		label: 'Median household income (nominal)',
		category: 'Income',
		kind: 'price',
		unitLabel: 'USD per year, current dollars',
		frequency: 'annual',
		seasonal: 'nsa',
		group: 'median-income-nominal',
		source: 'FRED',
		agency: 'U.S. Census Bureau',
		sourceId: 'MEHOINUSA646N',
		sourceUrl: fred('MEHOINUSA646N')
	},
	{
		id: 'median-income-real',
		label: 'Median household income (real)',
		category: 'Income',
		kind: 'price',
		unitLabel: 'USD per year, constant dollars',
		frequency: 'annual',
		seasonal: 'nsa',
		group: 'median-income-real',
		source: 'FRED',
		agency: 'U.S. Census Bureau',
		sourceId: 'MEHOINUSA672N',
		sourceUrl: fred('MEHOINUSA672N'),
		notes:
			'Constant dollars adjusted by the Census Bureau’s own price index (not CPI-U); the base year is the latest data year.'
	}
];

const byId = new Map(catalog.map((m) => [m.id, m]));

export function getMeta(id: string): SeriesMeta | undefined {
	return byId.get(id);
}

export interface SeriesGroup {
	group: string;
	label: string;
	variants: SeriesMeta[];
}

/** Unique groups in catalog order, each with its variants. */
export function groups(): SeriesGroup[] {
	const out = new Map<string, SeriesGroup>();
	for (const m of catalog) {
		const g = out.get(m.group);
		if (g) g.variants.push(m);
		else out.set(m.group, { group: m.group, label: m.label, variants: [m] });
	}
	return [...out.values()];
}

/** The preferred seasonal variant of a group if it exists, else the other one. */
export function variantFor(group: string, preferred: Seasonal): SeriesMeta | undefined {
	const variants = catalog.filter((m) => m.group === group);
	return variants.find((m) => m.seasonal === preferred) ?? variants[0];
}
