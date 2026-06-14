import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '../navigation/Navbar';
import { CommandPalette } from '../CommandPalette';

export function RootLayout({ children }: { children: ReactNode }) {
  const location = useLocation();

  // Natural document scroll: reset to top on navigation.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col text-foreground selection:bg-primary/25">
      {/* Global full-bleed backdrop: identical on every page, spans the full
          viewport (fixed), so no page ever looks boxed or inset. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute top-[-12%] right-[-6%] h-[760px] w-[760px] rounded-full bg-[hsl(var(--accent)/0.07)] blur-[140px]" />
        <div className="absolute bottom-[-12%] left-[-8%] h-[640px] w-[640px] rounded-full bg-[hsl(var(--accent)/0.04)] blur-[140px]" />
      </div>

      <Navbar />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
