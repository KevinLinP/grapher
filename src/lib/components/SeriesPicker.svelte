<script lang="ts">
	import { groups, variantFor } from '../series/catalog';
	import { groupColor } from '../state/derive';
	import type { ChartState } from '../state/chart.svelte';

	let { chart }: { chart: ChartState } = $props();

	const sections = $derived.by(() => {
		const out: [string, ReturnType<typeof groups>][] = [];
		for (const g of groups()) {
			const cat = variantFor(g.group, chart.config.seasonal)?.category ?? 'Other';
			const entry = out.find(([c]) => c === cat);
			if (entry) entry[1].push(g);
			else out.push([cat, [g]]);
		}
		return out;
	});
</script>

<fieldset class="space-y-3">
	<legend
		class="mb-1 text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400"
	>
		Series
	</legend>
	{#each sections as [category, items] (category)}
		<div>
			<div class="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{category}</div>
			<ul class="space-y-0.5">
				{#each items as g (g.group)}
					<li>
						<label
							class="flex cursor-pointer items-center gap-2 text-sm text-zinc-800 dark:text-zinc-100"
						>
							<input
								type="checkbox"
								class="size-3.5"
								style="accent-color: {groupColor(g.group)}"
								checked={chart.config.selectedGroups.includes(g.group)}
								onchange={() => chart.toggleGroup(g.group)}
							/>
							<span>{g.label}</span>
						</label>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</fieldset>
