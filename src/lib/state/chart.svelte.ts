import type { DisplayMode } from '../math';
import type { Seasonal, SeriesData } from '../series/types';
import {
	defaultConfig,
	derive,
	displayFor,
	type ChartConfig,
	type RebaseMode,
	type RefConfig,
	type Scale
} from './derive';

/** Reactive wrapper around the plain serializable ChartConfig. */
export class ChartState {
	config = $state<ChartConfig>(defaultConfig());
	data: Record<string, SeriesData>;
	derived = $derived.by(() => derive(this.config, this.data));

	constructor(data: Record<string, SeriesData>, initial?: Partial<ChartConfig>) {
		this.data = data;
		if (initial) this.config = { ...defaultConfig(), ...initial };
	}

	toggleGroup(group: string) {
		const s = this.config.selectedGroups;
		this.config.selectedGroups = s.includes(group) ? s.filter((g) => g !== group) : [...s, group];
	}
	setSeasonal(v: Seasonal) {
		this.config.seasonal = v;
		this.resetDisplay();
	}
	setScale(v: Scale) {
		this.config.scale = v;
	}
	setView(v: [string, string] | null) {
		this.config.view = v;
	}
	setMode(mode: RebaseMode) {
		this.config.rebase.mode = mode;
	}
	setRef(ref: RefConfig) {
		this.config.rebase.ref = ref;
		this.resetDisplay();
	}
	setDisplay(d: DisplayMode) {
		this.config.rebase.display = d;
	}
	setT0(d: string | null) {
		this.config.t0 = d;
	}
	setFitStart(d: string) {
		if (this.config.rebase.ref.kind === 'fit') this.config.rebase.ref.fitStart = d;
	}
	setRatePct(r: number) {
		if (this.config.rebase.ref.kind === 'fixedRate') this.config.rebase.ref.ratePct = r;
	}
	resetDisplay() {
		this.config.rebase.display = displayFor(this.config.rebase.ref, this.config.seasonal);
	}
}
