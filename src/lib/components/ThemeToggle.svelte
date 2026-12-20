<script lang="ts">
	import { onMount } from 'svelte';
	import { theme, toggleTheme } from '../state/theme.svelte';

	onMount(() => theme.init());
	const dark = $derived(theme.current === 'dark');
</script>

<button
	type="button"
	data-testid="theme-toggle"
	aria-label="Dark mode"
	aria-pressed={dark}
	title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
	class="inline-flex size-8 items-center justify-center rounded-md border border-zinc-300 text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-700"
	onclick={toggleTheme}
>
	<svg
		viewBox="0 0 24 24"
		class="size-4"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		{#if dark}
			<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
		{:else}
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
			/>
		{/if}
	</svg>
</button>
