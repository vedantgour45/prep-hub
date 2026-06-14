import { create } from 'zustand';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'prephub-theme';

function readStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: readStoredTheme(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* private mode - theme just won't persist */
    }
    applyTheme(theme);
    set({ theme });
  },
}));

// Sync the class on load (index.html applies it pre-paint to avoid a flash;
// this keeps the store and DOM consistent after hydration).
if (typeof document !== 'undefined') {
  applyTheme(readStoredTheme());
}
