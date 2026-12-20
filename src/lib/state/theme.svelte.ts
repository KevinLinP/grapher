export type Theme = 'light' | 'dark';

export const THEME_KEY = 'theme';

function readDom(): Theme {
	if (typeof document === 'undefined') return 'dark';
	return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

class ThemeState {
	current = $state<Theme>('dark');

	/** Sync from the <html> class (set before paint by the inline script in app.html). */
	init() {
		this.current = readDom();
	}

	set(theme: Theme) {
		this.current = theme;
		if (typeof document !== 'undefined') {
			document.documentElement.classList.toggle('dark', theme === 'dark');
		}
		try {
			localStorage.setItem(THEME_KEY, theme);
		} catch {
			// storage unavailable; the choice just won't persist
		}
	}

	toggle() {
		this.set(this.current === 'dark' ? 'light' : 'dark');
	}
}

export const theme = new ThemeState();
export const setTheme = (t: Theme) => theme.set(t);
export const toggleTheme = () => theme.toggle();
