import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Menu,
  Moon,
  Search,
  SquareTerminal,
  Sun,
  X,
} from 'lucide-react';
import { useThemeStore } from '../../stores/theme';
import { useUiStore } from '../../stores/ui';
import { cn } from '../../lib/utils';
import * as Dialog from '@radix-ui/react-dialog';

const NAV_ITEMS = [
  { label: 'Topics', path: '/topics' },
  { label: 'Visualizers', path: '/visualizer' },
  { label: 'Interview', path: '/interview' },
];

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen);

  return (
    <>
      {/* True Cohere navbar: white bg, hairline border, clean type */}
      <header className="sticky top-0 z-40 w-full border-b border-[hsl(var(--glass-edge))] bg-[hsl(var(--background)/0.6)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <NavLink to="/" className="flex items-center gap-2.5 focus-ring">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[hsl(var(--accent))] text-white shadow-sm">
              <SquareTerminal className="h-4 w-4" />
            </span>
            <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-[#17171c] dark:text-white">
              PrepHub
            </span>
          </NavLink>

          {/* Desktop nav - Cohere style: simple text links */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'text-[14px] font-medium transition-colors focus-ring',
                    isActive
                      ? 'text-[#17171c] dark:text-white'
                      : 'text-[#93939f] hover:text-[#17171c] dark:hover:text-white'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Search - Cohere pill style */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-full border bg-surface/80 px-3.5 py-1.5 text-[13px] font-medium text-muted-foreground backdrop-blur-sm transition-all hover:bg-surface hover:shadow-sm focus-ring"
                         >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded border bg-surface-muted px-1.5 font-mono text-[10px] font-medium" style={{ borderColor: '#d9d9dd' }}>
                <span>⌘</span>K
              </kbd>
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="hidden md:flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-ring"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Mobile hamburger */}
            <button
              className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted focus-ring"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm animate-overlay-in md:hidden" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-72 border-l border-[hsl(var(--glass-edge))] bg-[hsl(var(--background)/0.85)] backdrop-blur-2xl shadow-xl animate-drawer-in md:hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b" style={{ borderColor: '#d9d9dd' }}>
              <span className="font-display font-bold text-base tracking-tight">Menu</span>
              <Dialog.Close className="h-8 w-8 rounded flex items-center justify-center text-muted-foreground hover:bg-surface-muted">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>

            <nav className="flex flex-col px-6 py-6 gap-5">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'text-base font-medium transition-colors focus-ring',
                      isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mx-6 mt-2 border-t pt-6 flex items-center justify-between" style={{ borderColor: '#d9d9dd' }}>
              <span className="text-sm font-medium text-muted-foreground">Theme</span>
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-foreground focus-ring"
              >
                {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
