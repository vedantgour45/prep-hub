import { cn } from '../lib/utils';
import type { Difficulty } from '../types';

const STYLES: Record<Difficulty, string> = {
  Easy: 'text-[hsl(var(--success))] border-[hsl(var(--success)/0.35)] bg-[hsl(var(--success)/0.08)]',
  Medium: 'text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.35)] bg-[hsl(var(--warning)/0.08)]',
  Hard: 'text-[hsl(var(--danger))] border-[hsl(var(--danger)/0.35)] bg-[hsl(var(--danger)/0.08)]',
};

export function DifficultyPill({
  difficulty,
  className,
}: {
  difficulty: Difficulty;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-1.5 py-px font-mono text-[10px] lowercase',
        STYLES[difficulty],
        className,
      )}
    >
      {difficulty}
    </span>
  );
}
