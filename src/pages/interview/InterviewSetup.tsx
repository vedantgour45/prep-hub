import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Play, MessageSquareText } from 'lucide-react';
import { topicSummaries } from '../../data';
import {
  interviewQuestions,
  getInterviewQuestionsByTopic,
} from '../../data/interviewQuestions';
import { cn } from '../../lib/utils';

const TOTAL_QUESTIONS = 20;

export function InterviewSetup() {
  const navigate = useNavigate();

  // Default: all topics selected
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(topicSummaries.map((t) => t.id)),
  );

  const byTopic = useMemo(() => getInterviewQuestionsByTopic(), []);

  // How many interview questions exist for each topic (used as a hint)
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of topicSummaries) m[t.id] = byTopic[t.id]?.length ?? 0;
    return m;
  }, [byTopic]);

  const availableCount = useMemo(
    () =>
      interviewQuestions.filter((q) => selected.has(q.topicId)).length,
    [selected],
  );

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(topicSummaries.map((t) => t.id)));
  const clearAll = () => setSelected(new Set());

  const startInterview = () => {
    if (selected.size === 0) return;
    navigate('/interview/session', {
      state: { topicIds: Array.from(selected) },
    });
  };

  return (
    <div className="pt-2 px-1 max-w-5xl mx-auto">
      <header className="mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))] text-[11px] font-semibold uppercase tracking-wider mb-3">
          <MessageSquareText className="w-3.5 h-3.5" />
          Interview mode
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.05]">
          Mock interview, your topics.
        </h1>
        <p className="mt-3 text-[15px] text-[hsl(var(--muted-foreground))] leading-relaxed max-w-2xl">
          Pick the topics you want to be quizzed on. We'll shuffle{' '}
          {TOTAL_QUESTIONS} open-ended questions across them - the kind you'd
          actually speak through in a real interview.
        </p>
      </header>

      <div className="flex items-center justify-between mb-3">
        <div className="text-[13px] text-[hsl(var(--muted-foreground))]">
          <span className="font-semibold text-[hsl(var(--foreground))]">
            {selected.size}
          </span>{' '}
          of {topicSummaries.length} topics selected
          <span className="mx-2 text-[hsl(var(--subtle-foreground))]">·</span>
          <span className="font-semibold text-[hsl(var(--foreground))]">
            {availableCount}
          </span>{' '}
          questions available
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={selectAll}
            className="text-[12px] font-medium px-2.5 py-1 rounded-md border border-[hsl(var(--border))] hover:bg-[hsl(var(--surface-muted))] focus-ring"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="text-[12px] font-medium px-2.5 py-1 rounded-md border border-[hsl(var(--border))] hover:bg-[hsl(var(--surface-muted))] focus-ring"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 mb-8">
        {topicSummaries.map((t) => {
          const isOn = selected.has(t.id);
          const count = counts[t.id];
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => toggle(t.id)}
              aria-pressed={isOn}
              className={cn(
                'relative text-left rounded-xl border-2 px-3 py-2.5 transition-all focus-ring',
                isOn
                  ? 'bg-[hsl(var(--primary-soft))] border-[hsl(var(--primary))]'
                  : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] hover:border-[hsl(var(--primary)/0.4)]',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold leading-tight truncate">
                    {t.title}
                  </div>
                  <div
                    className={cn(
                      'text-[11px] mt-0.5 leading-tight',
                      isOn
                        ? 'text-[hsl(var(--primary))]'
                        : 'text-[hsl(var(--subtle-foreground))]',
                    )}
                  >
                    {count > 0
                      ? `${count} interview Q${count === 1 ? '' : 's'}`
                      : 'No questions yet'}
                  </div>
                </div>
                <span
                  className={cn(
                    'flex shrink-0 items-center justify-center w-5 h-5 rounded-md border-2 transition-all',
                    isOn
                      ? 'bg-[hsl(var(--primary))] border-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]'
                      : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
                  )}
                  aria-hidden
                >
                  {isOn && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="surface p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[14px] font-semibold">Ready to start?</div>
          <div className="text-[12px] text-[hsl(var(--muted-foreground))]">
            {selected.size === 0
              ? 'Select at least one topic to begin.'
              : availableCount === 0
                ? 'No interview questions are tagged to your selected topics yet.'
                : `We'll pick ${Math.min(TOTAL_QUESTIONS, availableCount)} ${
                    availableCount < TOTAL_QUESTIONS
                      ? `question${availableCount === 1 ? '' : 's'} (all that's available)`
                      : 'questions'
                  } across the selected topics.`}
          </div>
        </div>
        <button
          type="button"
          onClick={startInterview}
          disabled={selected.size === 0 || availableCount === 0}
          className={cn(
            'inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-semibold transition-all',
            'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]',
            'hover:opacity-90 focus-ring',
            'disabled:opacity-40 disabled:cursor-not-allowed',
          )}
        >
          <Play className="w-4 h-4" strokeWidth={2.5} />
          Start Interview
        </button>
      </div>

      <p className="mt-4 text-[11px] text-[hsl(var(--subtle-foreground))] leading-relaxed">
        Want to add more interview questions? Edit{' '}
        <code className="px-1.5 py-0.5 rounded bg-[hsl(var(--surface-muted))] border border-[hsl(var(--border-soft))] text-[10px]">
          src/data/interviewQuestions.ts
        </code>{' '}
        - just append to the array.
      </p>
    </div>
  );
}
