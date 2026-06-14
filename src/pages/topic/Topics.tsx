import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  Atom,
  Code2,
  Eye,
  FileType,
  FolderClosed,
  Globe,
  Languages,
  Layers,
  Palette,
  Play,
  Search,
  Shield,
  Smartphone,
  Sparkles,
  TestTube,
  Triangle,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import { topics, topicSummaries } from '../../data';
import { TopicCard } from '../../components/TopicCard';
import { useProgressStore } from '../../stores/progress';
import { cn } from '../../lib/utils';

const TOPIC_ICONS: Record<string, LucideIcon> = {
  atom: Atom,
  'code-2': Code2,
  eye: Eye,
  'file-type': FileType,
  globe: Globe,
  languages: Languages,
  layers: Layers,
  palette: Palette,
  search: Search,
  shield: Shield,
  smartphone: Smartphone,
  sparkles: Sparkles,
  'test-tube': TestTube,
  triangle: Triangle,
  wifi: Wifi,
  wrench: Wrench,
  zap: Zap,
};

export function Topics() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const done = useProgressStore((s) => s.done);
  const lastVisited = useProgressStore((s) => s.lastVisited);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return topicSummaries;
    return topicSummaries.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.id.includes(q),
    );
  }, [query]);

  const doneByTopic = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of topics) {
      m[t.id] = t.questions.filter((q) => done[q.id]).length;
    }
    return m;
  }, [done]);

  return (
    <div className="py-8 sm:py-12">
      {/* Page header */}
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Curriculum</p>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-[-0.03em]">
            Every topic. Real answers.
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            {topicSummaries.length} topics - ~300 questions. Pick a topic to start.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            placeholder="Filter topics..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(
              'h-10 w-full rounded-full pl-10 pr-4 text-sm',
              'border bg-surface/80 backdrop-blur-sm',
              'placeholder:text-muted-foreground text-foreground',
              'focus-ring transition-colors hover:bg-surface',
              'dark:bg-white/5 dark:border-white/10 dark:hover:bg-white/8',
            )}
            style={{ borderColor: '#d9d9dd' }}
          />
        </div>
      </header>

      {/* Continue where you left off */}
      {lastVisited && (
        <Link
          to={`/question/${lastVisited.questionId}`}
          className={cn(
            'group mb-6 flex items-center gap-3 rounded-2xl px-5 py-3.5 transition-all',
            'bg-[hsl(var(--accent)/0.12)] backdrop-blur-xl border border-[hsl(var(--accent)/0.3)] text-[hsl(var(--foreground))]',
            'hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] hover:bg-[hsl(var(--accent)/0.18)]',
          )}
        >
          <Play className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" />
          <span className="min-w-0 flex-1 truncate text-[13px] text-[hsl(var(--muted-foreground))]">
            Continue:{' '}
            <span className="font-semibold text-[hsl(var(--foreground))]">{lastVisited.title}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[hsl(var(--accent))]">
            resume
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}

      {/* Topic grid */}
      <nav aria-label="Topics">
        <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 list-none p-0 m-0">
          {filtered.map((topic) => {
            const doneCount = doneByTopic[topic.id] ?? 0;
            const progress =
              topic.count === 0 ? 0 : Math.round((doneCount / topic.count) * 100);
            return (
              <li key={topic.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/topic/${topic.id}`)}
                  className="group block rounded-2xl text-left focus-ring w-full h-full"
                  aria-label={`Open ${topic.title}`}
                >
                  <TopicCard
                    icon={TOPIC_ICONS[topic.icon] ?? FolderClosed}
                    title={topic.title}
                    description={topic.description}
                    count={`${topic.count}q`}
                    meta={`${doneCount}/${topic.count} done`}
                    progress={progress}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {filtered.length === 0 && (
        <div className="mt-12 rounded-2xl p-12 text-center text-sm text-muted-foreground bg-[#eeece7] dark:bg-white/5">
          No topics match "{query}".
        </div>
      )}
    </div>
  );
}
