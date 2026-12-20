import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { ChartState } from '../state/chart.svelte';
import { loadAllSeries } from '../state/testdata';
import Chart from './Chart.svelte';
import Navigator from './Navigator.svelte';
import RebaseControls from './RebaseControls.svelte';
import ScaleToggle from './ScaleToggle.svelte';
import SeasonalToggle from './SeasonalToggle.svelte';
import SeriesPicker from './SeriesPicker.svelte';
import Sources from './Sources.svelte';

const data = loadAllSeries();
const make = (init = {}) => new ChartState(data, init);

describe('SeriesPicker', () => {
	it('toggles selection', async () => {
		const chart = make();
		render(SeriesPicker, { chart });
		const box = screen.getByLabelText(/Gasoline/);
		expect(box).not.toBeChecked();
		await fireEvent.click(box);
		expect(chart.config.selectedGroups).toContain('gasoline-gallon');
		await fireEvent.click(box);
		expect(chart.config.selectedGroups).not.toContain('gasoline-gallon');
	});
});

describe('toggles', () => {
	it('ScaleToggle updates state', async () => {
		const chart = make();
		render(ScaleToggle, { chart });
		await fireEvent.click(screen.getByRole('button', { name: 'Log' }));
		expect(chart.config.scale).toBe('log');
		expect(screen.getByRole('button', { name: 'Log' })).toHaveAttribute('aria-pressed', 'true');
	});
	it('SeasonalToggle updates state', async () => {
		const chart = make();
		render(SeasonalToggle, { chart });
		await fireEvent.click(screen.getByRole('button', { name: 'Not adj.' }));
		expect(chart.config.seasonal).toBe('nsa');
	});
});

describe('RebaseControls', () => {
	it('shows only relevant inputs per reference kind and resets display', async () => {
		const chart = make();
		render(RebaseControls, { chart });
		expect(screen.queryByLabelText('t0 date')).toBeNull();
		await fireEvent.click(screen.getByRole('button', { name: 'Divide by' }));
		expect(screen.getByLabelText('t0 date')).toBeInTheDocument();
		expect(screen.queryByLabelText('Fit start date')).toBeNull();
		expect(screen.queryByLabelText('Growth rate (% per year)')).toBeNull();
		expect(screen.getByRole('button', { name: 'In t0 terms' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);

		// Big Mac (a price series) defaults to ratio.
		await fireEvent.change(screen.getByLabelText('Reference series'), {
			target: { value: 'big-mac-us' }
		});
		expect(chart.config.rebase.display).toBe('ratio');
		expect(screen.getByRole('button', { name: 'Ratio' })).toHaveAttribute('aria-pressed', 'true');

		await fireEvent.change(screen.getByLabelText('Reference type'), { target: { value: 'fit' } });
		expect(screen.getByLabelText('Fit start date')).toBeInTheDocument();
		expect(screen.getByTestId('fit-stats')).toHaveTextContent(/\d%\s*\/ yr/);
		expect(screen.getByTestId('fit-stats')).toHaveTextContent(/R²/);
		expect(chart.config.rebase.display).toBe('atT0');
		await fireEvent.click(screen.getByRole('button', { name: 'Ratio' }));
		expect(chart.config.rebase.display).toBe('ratio');

		await fireEvent.change(screen.getByLabelText('Reference type'), {
			target: { value: 'fixedRate' }
		});
		expect(screen.getByLabelText('Growth rate (% per year)')).toBeInTheDocument();
		expect(screen.queryByLabelText('Fit start date')).toBeNull();
		expect(screen.queryByTestId('fit-stats')).toBeNull();
		await fireEvent.input(screen.getByLabelText('Growth rate (% per year)'), {
			target: { value: '3' }
		});
		expect(chart.config.rebase.ref).toEqual({ kind: 'fixedRate', ratePct: 3 });
	});
});

describe('Chart', () => {
	it('renders one path per plotted series', () => {
		const chart = make({ selectedGroups: ['cpi-all', 'eggs-dozen', 'gasoline-gallon'] });
		const { container } = render(Chart, { chart, width: 800, height: 400 });
		expect(container.querySelectorAll('path[data-series]')).toHaveLength(3);
		expect(screen.getByTestId('y-label')).toHaveTextContent('Mixed units');
	});

	it('shows the t0 line when rebasing', () => {
		const chart = make({
			rebase: { mode: 'index', ref: { kind: 'series', group: 'cpi-all' }, display: 'atT0' },
			t0: '2005-01-01'
		});
		render(Chart, { chart, width: 800, height: 400 });
		expect(screen.getByTestId('t0-line')).toBeInTheDocument();
	});

	it('shows an empty message with no series', () => {
		render(Chart, { chart: make({ selectedGroups: [] }), width: 800 });
		expect(screen.getByText('No series to display')).toBeInTheDocument();
	});
});

describe('Navigator', () => {
	it('renders mini lines and a fit marker only for a fit reference', async () => {
		const chart = make();
		const { container } = render(Navigator, { chart, width: 800 });
		expect(container.querySelectorAll('path[data-nav-series]')).toHaveLength(2);
		expect(screen.queryByTestId('fit-marker')).toBeNull();
		chart.setMode('divide');
		chart.setRef({ kind: 'fit', group: 'cpi-all', fitStart: '2000-01-01' });
		expect(await screen.findByTestId('fit-marker')).toBeInTheDocument();
	});
});

describe('Sources', () => {
	it('shows credits for displayed series and updates with the selection', async () => {
		const chart = make();
		render(Sources, { chart });
		const box = screen.getByTestId('sources');
		expect(within(box).getByRole('link', { name: 'CPIAUCSL' })).toHaveAttribute(
			'href',
			'https://fred.stlouisfed.org/series/CPIAUCSL'
		);
		expect(box).not.toHaveTextContent('The Economist');
		chart.toggleGroup('big-mac-us');
		expect(await screen.findByText(/The Economist/)).toBeInTheDocument();
		expect(box).toHaveTextContent('CC BY 4.0');
		chart.toggleGroup('cpi-all');
		await Promise.resolve();
		expect(screen.queryByRole('link', { name: 'CPIAUCSL' })).toBeNull();
	});

	it('includes the rebase reference series even when not plotted', async () => {
		const chart = make({ selectedGroups: ['eggs-dozen'] });
		render(Sources, { chart });
		expect(screen.queryByText(/The Economist/)).toBeNull();
		chart.setMode('divide');
		chart.setRef({ kind: 'series', group: 'big-mac-us' });
		expect(await screen.findByText(/The Economist/)).toBeInTheDocument();
	});

	it('groups credits by agency and only for displayed series', async () => {
		const chart = make({ selectedGroups: ['cpi-all', 'eggs-dozen'] });
		render(Sources, { chart });
		const box = screen.getByTestId('sources');
		expect(box).toHaveTextContent(
			'U.S. Bureau of Labor Statistics via FRED (CPIAUCSL, APU0000708111)'
		);
		expect(box).not.toHaveTextContent('Census');
		expect(box).not.toHaveTextContent('Economist');
		chart.toggleGroup('median-income-nominal');
		await screen.findByText(/Census Bureau via FRED/);
		expect(box).toHaveTextContent('U.S. Census Bureau via FRED (MEHOINUSA646N)');
		chart.toggleGroup('big-mac-us');
		await screen.findByText(/The Economist/);
		expect(within(box).getByRole('link', { name: 'The Economist' })).toHaveAttribute(
			'href',
			'https://github.com/TheEconomist/big-mac-data'
		);
	});
});
