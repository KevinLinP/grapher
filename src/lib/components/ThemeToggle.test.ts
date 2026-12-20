import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import ThemeToggle from './ThemeToggle.svelte';

describe('ThemeToggle', () => {
	beforeEach(() => {
		localStorage.clear();
		document.documentElement.classList.add('dark');
	});
	afterEach(() => cleanup());

	it('reads the initial theme from the <html> class', () => {
		render(ThemeToggle);
		expect(screen.getByTestId('theme-toggle').getAttribute('aria-pressed')).toBe('true');
	});

	it('reads a light initial theme', () => {
		document.documentElement.classList.remove('dark');
		render(ThemeToggle);
		expect(screen.getByTestId('theme-toggle').getAttribute('aria-pressed')).toBe('false');
	});

	it('toggles the dark class and persists to localStorage', async () => {
		render(ThemeToggle);
		const btn = screen.getByTestId('theme-toggle');
		await fireEvent.click(btn);
		expect(document.documentElement.classList.contains('dark')).toBe(false);
		expect(localStorage.getItem('theme')).toBe('light');
		expect(btn.getAttribute('aria-pressed')).toBe('false');
		await fireEvent.click(btn);
		expect(document.documentElement.classList.contains('dark')).toBe(true);
		expect(localStorage.getItem('theme')).toBe('dark');
	});
});
