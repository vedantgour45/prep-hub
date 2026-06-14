import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import Fuse from 'fuse.js';
import {
  Activity,
  CornerDownLeft,
  FileText,
  FolderClosed,
  Search,
} from 'lucide-react';
import { topics } from '../data';
import { visualizers } from '../data/visualizers';
import { visualizerPath } from '../data/visualizerCategory';
import { useUiStore } from '../stores/ui';
import { cn } from '../lib/utils';

type ItemType = 'Topics' | 'Questions' | 'Visualizers';

interface PaletteItem {
  key: string;
  type: ItemType;
  title: string;
  subtitle: string;
  path: string;
  tags?: string[];
}

const TYPE_ORDER: ItemType[] = ['Topics', 'Questions', 'Visualizers'];

const TYPE_ICONS: Record<ItemType, typeof FileText> = {
  Topics: FolderClosed,
  Questions: FileText,
  Visualizers: Activity,
};

const ITEMS: PaletteItem[] = [
  ...topics.map(
    (t): PaletteItem => ({
      key: `topic-${t.id}`,
      type: 'Topics',
      title: t.title,
      subtitle: `${t.questions.length} questions`,
      path: `/topic/${t.id}`,
    }),
  ),
  ...visualizers.map(
    (v): PaletteItem => ({
      key: `vis-${v.id}`,
      type: 'Visualizers',
      title: v.title,
      subtitle: `${v.category} · ${v.description}`,
      path: visualizerPath(v.id),
    }),
  ),
  ...topics.flatMap((t) =>
    t.questions.map(
      (q): PaletteItem => ({
        key: `q-${q.id}`,
        type: 'Questions',
        title: q.title,
        subtitle: t.title,
        path: `/question/${q.id}`,
        tags: q.tags,
      }),
    ),
  ),
];

const fuse = new Fuse(ITEMS, {
  keys: [
    { name: 'title', weight: 0.7 },
    { name: 'tags', weight: 0.2 },
    { name: 'subtitle', weight: 0.1 },
  ],
  threshold: 0.38,
  ignoreLocation: true,
});

const DEFAULT_RESULTS: PaletteItem[] = [
  ...ITEMS.filter((i) => i.type === 'Topics').slice(0, 5),
  ...ITEMS.filter((i) => i.type === 'Visualizers').slice(0, 4),
];

export function CommandPalette() {
  const open = useUiStore((s) => s.paletteOpen);
  const setOpen = useUiStore((s) => s.setPaletteOpen);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useUiStore.getState().paletteOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  // Flat result list, ordered the same way it is rendered (grouped by type),
  // so the keyboard index always matches the visual order.
  const results = useMemo(() => {
    const q = query.trim();
    const found = q
      ? fuse.search(q, { limit: 14 }).map((r) => r.item)
      : DEFAULT_RESULTS;
    return TYPE_ORDER.flatMap((type) => found.filter((i) => i.type === type));
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (item: PaletteItem) => {
    setOpen(false);
    navigate(item.path);
  };

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = results[active];
      if (item) go(item);
    }
  };

  let flatIndex = -1;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 animate-overlay-in" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'fixed left-1/2 top-[12%] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2',
            // Frosted glass command palette in both themes
            'overflow-hidden rounded-2xl bg-[hsl(var(--surface)/0.8)] backdrop-blur-2xl backdrop-saturate-150',
            'border border-[hsl(var(--glass-edge))] [border-top-color:hsl(var(--glass-edge-strong))]',
            'shadow-[var(--shadow-lg)]',
            'animate-palette-in',
          )}
        >
          <Dialog.Title className="sr-only">Search PrepHub</Dialog.Title>

          <div className="flex items-center gap-2.5 px-4 border-b border-[hsl(var(--glass-edge))]">
            <Search className="h-4 w-4 shrink-0 text-subtle-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder="Search questions, topics, visualizers…"
              className="h-12 w-full bg-transparent text-[14px] text-foreground placeholder:text-subtle-foreground outline-none"
            />
            <kbd className="kbd shrink-0">esc</kbd>
          </div>

          <div
            ref={listRef}
            className="max-h-[340px] overflow-y-auto border-t border-border-soft p-1.5"
          >
            {results.length === 0 && (
              <p className="px-3 py-8 text-center text-[13px] text-muted-foreground">
                No results for "{query}".
              </p>
            )}

            {TYPE_ORDER.map((type) => {
              const group = results.filter((i) => i.type === type);
              if (group.length === 0) return null;
              const Icon = TYPE_ICONS[type];
              return (
                <div key={type} className="mb-1 last:mb-0">
                  <p className="px-2.5 pb-1 pt-2 font-mono text-[10px] uppercase tracking-wider text-subtle-foreground">
                    {type}
                  </p>
                  {group.map((item) => {
                    flatIndex++;
                    const idx = flatIndex;
                    const isActive = idx === active;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        data-active={isActive}
                        onMouseMove={() => setActive(idx)}
                        onClick={() => go(item)}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors',
                          isActive ? 'bg-[#eeece7] dark:bg-white/8' : 'hover:bg-[#f5f3ef] dark:hover:bg-white/5',
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive ? 'text-primary' : 'text-subtle-foreground',
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] text-foreground">
                            {item.title}
                          </span>
                          <span className="block truncate text-[11px] text-subtle-foreground">
                            {item.subtitle}
                          </span>
                        </span>
                        {isActive && (
                          <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-subtle-foreground" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-4 border-t border-border-soft px-4 py-2 text-[11px] text-subtle-foreground">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd">↑</kbd>
              <kbd className="kbd">↓</kbd>
              navigate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd">↵</kbd>
              open
            </span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
