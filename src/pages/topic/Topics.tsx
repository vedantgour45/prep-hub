import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { topicSummaries } from '../../data';
import { GradientCard } from '../../components/GradientCard';
import { cn } from '../../lib/utils';

export function Topics() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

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

  return (
    <div className="pt-2 px-1 max-w-7xl mx-auto">
      <header className="mb-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="hidden text-xs font-medium uppercase tracking-wider text-[hsl(var(--primary))] mb-3">
            Frontend interview prep
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.05]">
            Every topic. Real answers.
          </h1>
          <p className="mt-3 text-[15px] text-[hsl(var(--muted-foreground))] leading-relaxed">
            17 topics. ~300 questions. Pick a topic to start.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(var(--subtle-foreground))]" />
          <input
            placeholder="Search topics…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(
              'w-full h-10 pl-10 pr-3 rounded-lg text-sm',
              'bg-[hsl(var(--surface))] border border-[hsl(var(--border))]',
              'placeholder:text-[hsl(var(--subtle-foreground))]',
              'focus-ring',
            )}
          />
        </div>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {filtered.map((topic) => (
          <button
            key={topic.id}
            type="button"
            onClick={() => navigate(`/topic/${topic.id}`)}
            className="group block text-left focus-ring rounded-2xl"
            aria-label={`Open ${topic.title} folder`}
          >
            <GradientCard
              title={topic.title}
              description={topic.description}
              footerLabel={`${topic.count} ${topic.count === 1 ? 'question' : 'questions'}`}
            />
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="surface mt-10 p-10 text-center text-sm text-[hsl(var(--muted-foreground))]">
          No topics match "{query}".
        </div>
      )}
    </div>
  );
}
