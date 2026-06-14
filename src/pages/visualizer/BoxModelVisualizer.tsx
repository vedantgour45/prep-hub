import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

export function BoxModelVisualizer() {
  const [boxSizing, setBoxSizing] = useState<'content-box' | 'border-box'>('border-box');
  const [width, setWidth] = useState(200);
  const [padding, setPadding] = useState(20);
  const [border, setBorder] = useState(4);
  const [margin, setMargin] = useState(16);

  const contentWidth =
    boxSizing === 'border-box' ? Math.max(0, width - padding * 2 - border * 2) : width;
  const totalWidth = boxSizing === 'border-box' ? width : width + padding * 2 + border * 2;
  const occupiedWidth = totalWidth + margin * 2;

  const captionText =
    boxSizing === 'border-box'
      ? `width: ${width}px is the total. Padding (${padding * 2}px) and border (${border * 2}px) are inside it - content is ${contentWidth}px.`
      : `width: ${width}px is the content only. Padding (${padding * 2}px) and border (${border * 2}px) are added on top - total ${totalWidth}px.`;

  return (
    <VisualizerShell
      title="CSS box model"
      subtitle="Drag the sliders. Watch how box-sizing changes what `width` actually means."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Panel title="Preview">
            <div className="p-8 grid place-items-center min-h-[420px] bg-[hsl(var(--surface-muted))]">
              {/* Margin */}
              <div
                style={{ padding: margin }}
                className="relative bg-amber-500/10 border border-dashed border-amber-500/40 transition-all"
              >
                <Tag label="margin" pos="-top-2.5 left-4" tone="amber" />

                {/* Border */}
                <div
                  style={{ borderWidth: border, width: totalWidth }}
                  className="relative bg-rose-500/10 border-rose-400 border-solid transition-all"
                >
                  <Tag label="border" pos="-top-2.5 left-1/2 -translate-x-1/2" tone="rose" />

                  {/* Padding */}
                  <div
                    style={{ padding }}
                    className="relative bg-emerald-500/10 transition-all"
                  >
                    <Tag label="padding" pos="-top-2.5 right-4" tone="emerald" />

                    {/* Content */}
                    <div
                      style={{ width: contentWidth }}
                      className="h-16 bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] grid place-items-center text-sm font-medium transition-all"
                    >
                      content
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 grid grid-cols-3 gap-4 text-center border-t border-[hsl(var(--border-soft))]">
              <Stat label="content" value={`${contentWidth}px`} tone="primary" />
              <Stat label="box (width)" value={`${totalWidth}px`} />
              <Stat label="space taken" value={`${occupiedWidth}px`} />
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Controls">
            <div className="p-4 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-2">
                  box-sizing
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(['content-box', 'border-box'] as const).map((v) => (
                    <button
                      key={v}
                      onClick={() => setBoxSizing(v)}
                      className={cn(
                        'h-9 rounded-md text-sm font-medium border transition-colors',
                        boxSizing === v
                          ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                          : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
                      )}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <Slider label="width" value={width} min={50} max={400} onChange={setWidth} />
              <Slider label="padding" value={padding} min={0} max={48} onChange={setPadding} />
              <Slider label="border" value={border} min={0} max={20} onChange={setBorder} />
              <Slider label="margin" value={margin} min={0} max={64} onChange={setMargin} />
            </div>
          </Panel>
          <Caption step={contentWidth + padding + border + margin} text={captionText} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['box-model']} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <label className="text-[13px] font-medium">{label}</label>
        <span className="text-xs font-mono text-[hsl(var(--muted-foreground))]">{value}px</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[hsl(var(--primary))]"
      />
    </div>
  );
}

function Tag({
  label,
  pos,
  tone,
}: {
  label: string;
  pos: string;
  tone: 'amber' | 'rose' | 'emerald';
}) {
  const colors: Record<typeof tone, string> = {
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border border-amber-200 dark:border-amber-800',
    rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400 border border-rose-200 dark:border-rose-800',
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800',
  };
  return (
    <span
      className={cn(
        'absolute text-[10px] font-medium px-1.5 py-0.5 rounded uppercase tracking-wider',
        pos,
        colors[tone],
      )}
    >
      {label}
    </span>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'primary' }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
        {label}
      </p>
      <p
        className={cn(
          'font-mono text-sm',
          tone === 'primary' ? 'text-[hsl(var(--primary))] font-medium' : '',
        )}
      >
        {value}
      </p>
    </div>
  );
}
