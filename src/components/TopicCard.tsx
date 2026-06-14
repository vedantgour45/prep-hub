import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { TILT_TRANSFORM, tiltHandlers } from '../lib/tilt';

interface TopicCardProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Small monospace label rendered top-right (e.g. "42q"). */
  count?: string;
  /** Monospace footer label (e.g. "~96 min" or "12 modules"). */
  meta?: string;
  /** 0-100. When provided, renders a progress bar above the footer. */
  progress?: number;
  className?: string;
}

/**
 * Cohere-style topic card: Soft Stone flat base (#eeece7) with glass overlay
 * on hover. Blends Cohere editorial aesthetic with subtle glassmorphism.
 */
export function TopicCard({
  icon: Icon,
  title,
  description,
  count,
  meta,
  progress,
  className,
}: TopicCardProps) {
  const hasProgress = typeof progress === 'number';

  return (
    <article
      {...tiltHandlers()}
      style={{ transform: TILT_TRANSFORM }}
      className={cn(
        'relative flex h-full min-h-[140px] flex-col overflow-hidden rounded-2xl p-5',
        // Frosted glass card with a soft highlighted top edge
        'bg-[hsl(var(--surface)/var(--glass-fill))] backdrop-blur-xl',
        'border border-[hsl(var(--glass-edge))] [border-top-color:hsl(var(--glass-edge-strong))]',
        'shadow-[var(--shadow-glass)] will-change-transform [transform-style:preserve-3d]',
        'transition-[transform,box-shadow,background-color] duration-200 ease-out',
        'group-hover:[--ty:-6px] group-hover:shadow-[var(--shadow-lg)]',
        'group-hover:bg-[hsl(var(--surface)/0.82)]',
        className,
      )}
    >
      {/* Cursor spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(340px circle at var(--mx,50%) var(--my,50%), hsl(var(--accent) / 0.1), transparent 60%)',
        }}
      />

      {/* Icon + count row */}
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[hsl(var(--accent))] text-white shadow-sm">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] font-semibold leading-tight tracking-[-0.01em] text-[hsl(var(--foreground))]">
            {title}
          </h3>
          {count && (
            <span className="mt-0.5 block font-mono text-[10px] font-medium text-[hsl(var(--subtle-foreground))] uppercase tracking-wider">
              {count}
            </span>
          )}
        </div>
      </div>

      {description && (
        <p className="mt-3 text-[12.5px] leading-relaxed text-[hsl(var(--muted-foreground))] line-clamp-2">
          {description}
        </p>
      )}

      {(hasProgress || meta) && (
        <div className="mt-auto pt-4">
          {hasProgress && (
            <div className="h-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[hsl(var(--accent))] transition-[width] duration-500"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
          )}
          <div
            className={cn(
              'flex items-center justify-between font-mono text-[11px] text-[hsl(var(--subtle-foreground))]',
              hasProgress && 'mt-2',
            )}
          >
            <span>{meta}</span>
            {hasProgress && (
              <span className={progress > 0 ? 'text-[hsl(var(--accent))] font-medium' : undefined}>
                {Math.round(progress)}%
              </span>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
