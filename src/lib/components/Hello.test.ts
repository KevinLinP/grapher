import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Hello from './Hello.svelte';

describe('Hello', () => {
	it('renders the name prop', () => {
		render(Hello, { name: 'grapher' });
		expect(screen.getByText('Hello, grapher!')).toBeInTheDocument();
	});
});
