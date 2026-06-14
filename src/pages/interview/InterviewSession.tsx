import { Fragment, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  RotateCcw,
  CheckCircle2,
  MessageSquareText,
} from 'lucide-react';
import {
  pickInterviewQuestions,
  type InterviewQuestion,
} from '../../data/interviewQuestions';
import { topicSummaries } from '../../data';
import { cn } from '../../lib/utils';

const TOTAL_QUESTIONS = 20;

interface LocationState {
  topicIds?: string[];
}

export function InterviewSession() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const topicIds = state?.topicIds ?? [];

  // If user lands on /interview/session directly (no topic state), bounce to setup
  useEffect(() => {
    if (!topicIds.length) navigate('/interview', { replace: true });
  }, [topicIds.length, navigate]);

  const [questions, setQuestions] = useState<InterviewQuestion[]>(() =>
    pickInterviewQuestions(topicIds, TOTAL_QUESTIONS),
  );
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [marked, setMarked] = useState<Set<string>>(new Set());

  const current = questions[index];
  const total = questions.length;
  const isLast = index === total - 1;
  const isFirst = index === 0;

  const topicTitleById = useMemo(() => {
    const m: Record<string, string> = {};
    for (const t of topicSummaries) m[t.id] = t.title;
    return m;
  }, []);

  const next = () => {
    if (isLast) return;
    setIndex((i) => i + 1);
    setShowAnswer(false);
  };
  const prev = () => {
    if (isFirst) return;
    setIndex((i) => i - 1);
    setShowAnswer(false);
  };
  const restart = () => {
    setQuestions(pickInterviewQuestions(topicIds, TOTAL_QUESTIONS));
    setIndex(0);
    setShowAnswer(false);
    setMarked(new Set());
  };

  const markCurrent = () => {
    if (!current) return;
    setMarked((m) => (m.has(current.id) ? m : new Set(m).add(current.id)));
  };

  const revealAnswer = () => {
    setShowAnswer(true);
    markCurrent();
  };

  // Keyboard: space toggles the answer, arrow keys navigate.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest('input, textarea, select, [contenteditable="true"]'))
        return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (showAnswer) {
          setShowAnswer(false);
        } else {
          setShowAnswer(true);
          if (current) {
            setMarked((m) =>
              m.has(current.id) ? m : new Set(m).add(current.id),
            );
          }
        }
      } else if (e.key === 'ArrowRight' && !isLast) {
        setIndex((i) => i + 1);
        setShowAnswer(false);
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        setIndex((i) => i - 1);
        setShowAnswer(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFirst, isLast, showAnswer, current]);

  if (!current) {
    return (
      <div className="pt-2 px-1 max-w-3xl mx-auto">
        <div className="surface p-10 text-center">
          <p className="text-[14px] text-[hsl(var(--muted-foreground))]">
            No interview questions match your selected topics yet.
          </p>
          <button
            type="button"
            onClick={() => navigate('/interview')}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:opacity-90 focus-ring"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to setup
          </button>
        </div>
      </div>
    );
  }

  const progressPct = ((index + 1) / total) * 100;

  return (
    <div className="pt-2 px-1 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => navigate('/interview')}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] focus-ring rounded-md px-1.5 py-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Setup
        </button>
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] focus-ring rounded-md px-1.5 py-1"
            title="Reshuffle questions"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))] font-semibold">
              <MessageSquareText className="w-3 h-3" />
              Interview
            </span>
            <span className="text-[hsl(var(--muted-foreground))] font-medium">
              Question {index + 1} of {total}
            </span>
          </div>
          <span className="text-[hsl(var(--subtle-foreground))]">
            {marked.size} reviewed
          </span>
        </div>
        <div className="h-1.5 w-full bg-[hsl(var(--surface-muted))] rounded-full overflow-hidden">
          <div
            className="h-full bg-[hsl(var(--primary))] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="surface p-6 sm:p-8"
        >
        <div className="flex items-center gap-2 mb-4">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[hsl(var(--surface-muted))] border border-[hsl(var(--border-soft))] text-[hsl(var(--muted-foreground))]">
            {topicTitleById[current.topicId] ?? current.topicId}
          </span>
          <span
            className={cn(
              'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border',
              current.difficulty === 'Easy' &&
                'bg-[hsl(var(--success)/0.1)] border-[hsl(var(--success)/0.3)] text-[hsl(var(--success))]',
              current.difficulty === 'Medium' &&
                'bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.3)] text-[hsl(var(--warning))]',
              current.difficulty === 'Hard' &&
                'bg-[hsl(var(--danger)/0.1)] border-[hsl(var(--danger)/0.3)] text-[hsl(var(--danger))]',
            )}
          >
            {current.difficulty}
          </span>
          {marked.has(current.id) && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Reviewed
            </span>
          )}
        </div>

        <h2 className="text-[19px] sm:text-[22px] font-bold leading-snug tracking-tight">
          {current.question}
        </h2>

        {/* Answer toggle */}
        <div className="mt-6">
          {!showAnswer ? (
            <button
              type="button"
              onClick={revealAnswer}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold border-2 border-[hsl(var(--primary))] text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary-soft))] focus-ring"
            >
              <Eye className="w-4 h-4" />
              View answer
            </button>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setShowAnswer(false)}
                className="mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-[12px] font-medium text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] focus-ring"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Hide
              </button>
              <div className="rounded-xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-muted))] p-4 sm:p-5 text-[14px] leading-[1.7] text-[hsl(var(--foreground))] whitespace-pre-wrap">
                <MarkdownText text={current.answer} />
              </div>
            </div>
          )}
        </div>
        </motion.div>
      </AnimatePresence>

      {/* Nav */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={prev}
          disabled={isFirst}
          className={cn(
            'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold border focus-ring transition-all',
            'bg-[hsl(var(--surface))] border-[hsl(var(--border))] hover:bg-[hsl(var(--surface-muted))]',
            'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[hsl(var(--surface))]',
          )}
        >
          <ArrowLeft className="w-4 h-4" />
          Previous
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:opacity-90 focus-ring"
          >
            <RotateCcw className="w-4 h-4" />
            Restart with new set
          </button>
        ) : (
          <button
            type="button"
            onClick={next}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:opacity-90 focus-ring"
          >
            Next
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Keyboard hints */}
      <div className="mt-4 hidden items-center justify-center gap-5 text-[11px] text-[hsl(var(--subtle-foreground))] sm:flex">
        <span className="inline-flex items-center gap-1.5">
          <kbd className="kbd">space</kbd>
          reveal / hide answer
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="kbd">←</kbd>
          <kbd className="kbd">→</kbd>
          navigate
        </span>
      </div>
    </div>
  );
}

/**
 * Inline markdown renderer: backticked segments with embedded newlines become
 * fenced code blocks; short backticks render as plain text with the backticks
 * stripped. Mirrors the behaviour used on the question page.
 */
function MarkdownText({ text }: { text: string }) {
  const parts = text.split('`');
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        const isCodeBlock = part.includes('\n');
        if (isCodeBlock) {
          return (
            <pre
              key={i}
              className="my-2 rounded-lg bg-[hsl(230_30%_10%)] border border-[hsl(230_25%_18%)] p-3 overflow-x-auto"
            >
              <code className="text-[hsl(220_15%_88%)] font-mono text-[12px] leading-[1.55] whitespace-pre">
                {part}
              </code>
            </pre>
          );
        }
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[12px]"
          >
            {part}
          </code>
        );
      })}
    </>
  );
}
