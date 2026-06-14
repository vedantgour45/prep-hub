import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock, Flame, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { getTopicById } from '../../data';
import { DifficultyPill } from '../../components/DifficultyPill';
import { useProgressStore } from '../../stores/progress';
import { cn } from '../../lib/utils';
import { TILT_TRANSFORM, tiltHandlers } from '../../lib/tilt';
import type { Question } from '../../types';

type DifficultyFilter = 'All' | 'Easy' | 'Medium' | 'Hard';
const DIFFICULTY_OPTIONS: DifficultyFilter[] = ['All', 'Easy', 'Medium', 'Hard'];

// Difficulty -> theme token used for the card's glow/spotlight tint.
const DIFF_VAR: Record<Question['difficulty'], string> = {
  Easy: '--success',
  Medium: '--warning',
  Hard: '--danger',
};

/** "Heat" meter for how often a question shows up in interviews. */
function FrequencyDots({ value }: { value: number }) {
  return (
    <span
      className="flex items-center gap-1"
      title={`Interview frequency ${value}/5`}
    >
      <Flame className="h-3 w-3 text-[hsl(var(--accent))]" />
      <span className="flex gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            className={cn(
              'h-1 w-1.5 rounded-full transition-colors',
              i < value ? 'bg-[hsl(var(--accent))]' : 'bg-foreground/15',
            )}
          />
        ))}
      </span>
    </span>
  );
}

/** A floating, cursor-reactive question card (3D tilt + spotlight). */
function QuestionCard({
  q,
  number,
  isDone,
}: {
  q: Question;
  number: number;
  isDone: boolean;
}) {
  const tintVar = DIFF_VAR[q.difficulty];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
    >
      <Link
        to={`/question/${q.id}`}
        {...tiltHandlers()}
        style={{ transform: TILT_TRANSFORM }}
        className={cn(
          'group relative flex h-full min-h-[156px] flex-col overflow-hidden rounded-2xl p-5',
          'bg-[hsl(var(--surface)/var(--glass-fill))] backdrop-blur-xl',
          'border border-[hsl(var(--glass-edge))] [border-top-color:hsl(var(--glass-edge-strong))]',
          'shadow-[var(--shadow-glass)] transition-[box-shadow,transform,background-color] duration-200 ease-out',
          'hover:[--ty:-4px] hover:shadow-[var(--shadow-lg)] focus-ring will-change-transform [transform-style:preserve-3d]',
          isDone && 'border-[hsl(var(--success)/0.35)]',
        )}
      >
        {/* Cursor spotlight, tinted by difficulty */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(360px circle at var(--mx,50%) var(--my,50%), hsl(var(${tintVar}) / 0.14), transparent 60%)`,
          }}
        />
        {/* Difficulty corner glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-30 blur-2xl transition-opacity duration-300 group-hover:opacity-60"
          style={{ background: `hsl(var(${tintVar}))` }}
        />
        {/* Ghost index watermark */}
        <span className="pointer-events-none absolute -bottom-4 right-1.5 font-mono text-6xl font-black leading-none tabular-nums text-foreground/[0.05]">
          {String(number).padStart(2, '0')}
        </span>

        {/* Top row */}
        <div className="relative flex items-center justify-between">
          <DifficultyPill difficulty={q.difficulty} />
          {isDone ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--success)/0.12)] px-2 py-0.5 text-[10px] font-medium text-[hsl(var(--success))]">
              <CheckCircle2 className="h-3 w-3" /> Done
            </span>
          ) : (
            <FrequencyDots value={q.frequency} />
          )}
        </div>

        {/* Title */}
        <h3 className="relative mt-3 text-[15px] font-semibold leading-snug text-foreground line-clamp-2">
          {q.title}
        </h3>

        {/* Footer */}
        <div className="relative mt-auto flex items-center justify-between pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Clock className="h-3 w-3" /> {q.timeToComplete}m
            </span>
            {q.tags?.[0] && (
              <span className="truncate font-mono text-[11px] text-muted-foreground">
                #{q.tags[0]}
              </span>
            )}
          </div>
          <span className="inline-flex shrink-0 -translate-x-1 items-center gap-1 text-[12px] font-medium text-[hsl(var(--accent))] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
            Start <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

export function TopicPage() {
  const { topicId } = useParams();
  const topic = topicId ? getTopicById(topicId) : undefined;

  const [difficulty, setDifficulty] = useState<DifficultyFilter>('All');
  const [query, setQuery] = useState('');
  const done = useProgressStore((s) => s.done);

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
      <div className="mt-12 mx-auto max-w-md rounded-2xl p-10 text-center bg-[#eeece7] dark:bg-white/5">
        <h2 className="text-xl font-semibold">Topic not found</h2>
        <Link
          to="/topics"
          className="mt-3 inline-block text-sm text-[hsl(var(--accent))] hover:underline"
        >
          - Back to all topics
        </Link>
      </div>
    );
  }

  const totalMinutes = topic.questions.reduce((s, q) => s + q.timeToComplete, 0);
  const doneCount = topic.questions.filter((q) => done[q.id]).length;
  const progressPct =
    topic.questions.length === 0
      ? 0
      : Math.round((doneCount / topic.questions.length) * 100);

  return (
    <div className="pb-24 pt-8">
      {/* Back nav */}
      <Link
        to="/topics"
        className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors mb-8 group"
      >
        <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
        All Topics
      </Link>

      {/* Topic header */}
      <header className="mb-8">
        {/* Eyebrow */}
        <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          {topic.questions.length} questions - ~{totalMinutes} min - {doneCount}/{topic.questions.length} done
        </p>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.04em] text-[#17171c] dark:text-white">
          {topic.title}
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
          {topic.description}
        </p>

        {/* Progress bar - Cohere thin rule style */}
        <div className="mt-6 max-w-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[11px] text-muted-foreground">{progressPct}% complete</span>
          </div>
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#d9d9dd] dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#17171c] dark:bg-white transition-[width] duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        {/* Difficulty filter chips - Cohere pill style */}
        <div className="flex items-center gap-2 flex-wrap">
          {DIFFICULTY_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={cn(
                'h-8 px-4 rounded-full text-[13px] font-medium transition-all focus-ring',
                difficulty === d
                  ? 'bg-[#17171c] text-white dark:bg-white dark:text-[#17171c] shadow-sm'
                  : 'border text-muted-foreground hover:text-foreground hover:border-foreground/30 dark:border-white/10 dark:hover:border-white/30',
              )}
              style={difficulty !== d ? { borderColor: '#d9d9dd' } : {}}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-60">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            placeholder="Find a question..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(
              'w-full h-9 pl-10 pr-4 rounded-full text-[13px]',
              'border bg-surface/80 backdrop-blur-sm',
              'placeholder:text-muted-foreground text-foreground',
              'focus-ring transition-colors hover:bg-surface',
              'dark:bg-white/5 dark:border-white/10 dark:hover:bg-white/8',
            )}
            style={{ borderColor: '#d9d9dd' }}
          />
        </div>
      </div>

      {/* Question grid - floating, cursor-reactive cards */}
      <motion.div
        layout
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <AnimatePresence mode="popLayout">
          {questions.map((q) => (
            <QuestionCard
              key={q.id}
              q={q}
              number={topic.questions.indexOf(q) + 1}
              isDone={!!done[q.id]}
            />
          ))}
        </AnimatePresence>
      </motion.div>

      {questions.length === 0 && (
        <div className="surface mt-2 p-12 text-center text-sm text-muted-foreground">
          No questions match. Try a different filter.
        </div>
      )}
    </div>
  );
}
