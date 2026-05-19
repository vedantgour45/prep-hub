import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';

interface GradientCardProps {
  title: string;
  description?: string;
  /** Small label rendered to the right of the title (e.g., "12 modules"). */
  footerLabel?: string;
  /** Custom footer slot. If omitted, an arrow pill with `footerLabel` is shown. */
  footer?: ReactNode;
  className?: string;
}

export function GradientCard({
  title,
  description,
  footerLabel,
  footer,
  className,
}: GradientCardProps) {
  return (
    <div
      className={cn(
        'relative h-full overflow-hidden',
        'rounded-2xl border-2 border-[rgba(25,0,57,0.5)]',
        'bg-linear-to-br from-[#120029] via-purple-900/80 to-[rgba(158,94,241,0.2)]',
        'backdrop-blur-md text-white',
        'p-3 flex flex-col justify-center gap-3 min-h-[140px]',
        'transition-all duration-500',
        'group-hover:-translate-y-0.5 group-hover:shadow-xl group-hover:shadow-purple-900/50',
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-linear-to-br from-purple-600/30 via-fuchsia-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_50%_50%,rgba(120,50,190,0.1),transparent_60%)]" />

      <div className="z-10 space-y-1 pr-8">
        <h3 className="text-[15px] font-bold leading-tight bg-linear-to-r from-white via-purple-100 to-purple-200 bg-clip-text text-transparent line-clamp-2">
          {title}
        </h3>
        {description && (
          <p className="text-[12px] text-purple-100/80 leading-snug line-clamp-2">
            {description}
          </p>
        )}
      </div>

      {(footer || footerLabel) && (
        <div className="z-10">
          {footer ?? <GradientPill label={footerLabel!} />}
        </div>
      )}
    </div>
  );
}

export function GradientPill({ label }: { label: string }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5',
        'px-2.5 py-1 rounded-full border border-purple-100/30 bg-purple-900/10',
        'backdrop-blur-md transition-all duration-300',
        'group-hover:border-purple-300/50 group-hover:shadow-lg group-hover:shadow-purple-500/20',
      )}
    >
      <span className="text-[11px] font-medium tracking-wide">{label}</span>
      <ArrowRight className="w-3 h-3 transition-transform duration-300 group-hover:translate-x-0.5" />
    </span>
  );
}
