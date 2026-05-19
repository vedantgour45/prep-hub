import type { ReactNode } from 'react';
import { Sidebar } from '../navigation/Sidebar';

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen text-foreground selection:bg-primary/30 selection:text-foreground">
      <Sidebar />
      <main className="flex-1 relative overflow-x-hidden pt-4">
        <div className="max-w-[1600px] mx-auto px-4 lg:px-8 pb-10 h-[calc(100vh-1rem)] overflow-y-auto no-scrollbar">
          {children}
        </div>
      </main>
    </div>
  );
}
