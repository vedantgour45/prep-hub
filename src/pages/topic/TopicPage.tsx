import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Clock, Search } from 'lucide-react';
import { getTopicById } from '../../data';
import { cn } from '../../lib/utils';
import type { Question } from '../../types';

type DifficultyFilter = 'All' | 'Easy' | 'Medium' | 'Hard';
const DIFFICULTY_OPTIONS: DifficultyFilter[] = ['All', 'Easy', 'Medium', 'Hard'];

export function TopicPage() {
  const { topicId } = useParams();
  const topic = topicId ? getTopicById(topicId) : undefined;

  const [difficulty, setDifficulty] = useState<DifficultyFilter>('All');
  const [query, setQuery] = useState('');

  const questions = useMemo<Question[]>(() => {
    if (!topic) return [];
    const q = query.trim().toLowerCase();
    return topic.questions.filter((qn) => {
      if (difficulty !== 'All' && qn.difficulty !== difficulty) return false;
      if (q && !qn.title.toLowerCase().includes(q) && !qn.tags?.some((t) => t.includes(q)))
        return false;
      return true;
    });
  }, [topic, difficulty, query]);

  if (!topic) {
    return (
      <div className="surface mt-10 mx-auto max-w-md p-10 text-center">
        <h2 className="text-xl font-semibold">Topic not found</h2>
        <Link
          to="/topics"
          className="mt-3 inline-block text-sm text-[hsl(var(--primary))] hover:underline"
        >
          ← Back to all topics
        </Link>
      </div>
    );
  }

  const totalMinutes = topic.questions.reduce((s, q) => s + q.timeToComplete, 0);

  return (
    <div className="pb-24 pt-6 px-2 max-w-7xl">
      {/* Back nav */}
      <Link
        to="/topics"
        className="inline-flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        All Topics
      </Link>

      {/* Header */}
      <header className="mb-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--primary))] mb-2">
          {topic.questions.length} questions · ~{totalMinutes} min
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          {topic.title}
        </h1>
        <p className="mt-2 text-[15px] text-[hsl(var(--muted-foreground))] max-w-2xl leading-relaxed">
          {topic.description}
        </p>
      </header>

      {/* Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 flex-wrap">
          {DIFFICULTY_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={cn(
                "h-8 px-3 rounded-full text-xs font-medium transition-colors focus-ring",
                difficulty === d
                  ? "bg-[hsl(var(--primary))] text-white"
                  : "surface text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
              )}
            >
              {d}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(var(--subtle-foreground))]" />
          <input
            placeholder="Find a question…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(
              "w-full h-9 pl-9 pr-3 rounded-lg text-sm",
              "bg-[hsl(var(--surface))] border border-[hsl(var(--border))]",
              "placeholder:text-[hsl(var(--subtle-foreground))]",
              "focus-ring",
            )}
          />
        </div>
      </div>

      {/* Question list — calm rows, easy to scan */}
      <div className="surface overflow-hidden">
        {questions.map((q, i) => (
          <Link
            key={q.id}
            to={`/question/${q.id}`}
            className={cn(
              "group flex items-center gap-4 px-5 py-4",
              "border-b border-[hsl(var(--border-soft))] last:border-b-0",
              "hover:bg-[hsl(var(--surface-muted))] transition-colors",
            )}
          >
            <span className="shrink-0 w-8 text-center text-xs font-medium text-[hsl(var(--subtle-foreground))] tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-[15px] text-[hsl(var(--foreground))] truncate">
                {q.title}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[hsl(var(--subtle-foreground))]">
                <DifficultyPill difficulty={q.difficulty} />
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {q.timeToComplete} min
                </span>
                {q.tags?.slice(0, 3).map((tag) => (
                  <span key={tag} className="text-[11px]">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[hsl(var(--subtle-foreground))] group-hover:text-[hsl(var(--primary))] group-hover:translate-x-0.5 transition-all" />
          </Link>
        ))}

        {questions.length === 0 && (
          <div className="p-10 text-center text-sm text-[hsl(var(--muted-foreground))]">
            No questions match. Try a different filter.
          </div>
        )}
      </div>
    </div>
  );
}

function DifficultyPill({ difficulty }: { difficulty: Question['difficulty'] }) {
  const styles = {
    Easy: 'text-emerald-700 bg-emerald-50 ring-emerald-200',
    Medium: 'text-amber-700 bg-amber-50 ring-amber-200',
    Hard: 'text-rose-700 bg-rose-50 ring-rose-200',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ring-1',
        styles[difficulty],
      )}
    >
      {difficulty}
    </span>
  );
}
