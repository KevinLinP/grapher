<script lang="ts">
	let {
		label,
		options,
		value,
		onselect
	}: {
		label: string;
		options: { value: string; label: string }[];
		value: string;
		onselect: (v: string) => void;
	} = $props();
</script>

<div role="group" aria-label={label}>
	<div class="mb-1 text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
		{label}
	</div>
	<div
		class="inline-flex overflow-hidden rounded-md border border-zinc-300 text-sm dark:border-zinc-600"
	>
		{#each options as o (o.value)}
			<button
				type="button"
				aria-pressed={value === o.value}
				class="px-3 py-1 transition-colors {value === o.value
					? 'bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900'
					: 'bg-white text-zinc-700 hover:bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'}"
				onclick={() => onselect(o.value)}
			>
				{o.label}
			</button>
		{/each}
	</div>
</div>
