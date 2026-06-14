import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

type Preset = 'equal' | 'sidebar' | 'auto-fit' | 'named';

const PRESETS: Record<Preset, { columns: string; rows: string; description: string }> = {
  equal: {
    columns: 'repeat(3, 1fr)',
    rows: 'auto',
    description: 'Three equal-width tracks. The fr unit splits available space evenly.',
  },
  sidebar: {
    columns: '240px 1fr',
    rows: 'auto',
    description: 'Fixed sidebar + a fluid main column that absorbs whatever space remains.',
  },
  'auto-fit': {
    columns: 'repeat(auto-fit, minmax(160px, 1fr))',
    rows: 'auto',
    description: 'Responsive card grid: tracks materialize as space allows. No media queries needed.',
  },
  named: {
    columns: '180px 1fr 180px',
    rows: '60px 1fr 40px',
    description: 'Three columns, three rows. Classic "holy grail" layout.',
  },
};

export function CSSGridVisualizer() {
  const [preset, setPreset] = useState<Preset>('equal');
  const [gap, setGap] = useState(12);
  const [items, setItems] = useState(6);
  const cfg = PRESETS[preset];

  return (
    <VisualizerShell
      title="CSS Grid"
      subtitle="Two-dimensional layout: define tracks, items fill them. Pick a preset to compare patterns."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Panel title="Preview">
            <div
              className="p-4 bg-[hsl(var(--surface-muted))] border-y border-[hsl(var(--border-soft))]"
              style={{
                display: 'grid',
                gridTemplateColumns: cfg.columns,
                gridTemplateRows: cfg.rows,
                gap,
                minHeight: 280,
              }}
            >
              {Array.from({ length: items }, (_, i) => (
                <div
                  key={i}
                  className="bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] grid place-items-center rounded-md text-sm font-medium transition-all"
                  style={{ minHeight: 50 }}
                >
                  {i + 1}
                </div>
              ))}
            </div>
            <pre className="p-4 text-[12.5px] font-mono leading-relaxed bg-[hsl(var(--surface))]">
{`.grid {
  display: grid;
  grid-template-columns: ${cfg.columns};
  grid-template-rows: ${cfg.rows};
  gap: ${gap}px;
}`}
            </pre>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Layout preset">
            <div className="p-4 grid grid-cols-2 gap-2">
              {(Object.keys(PRESETS) as Preset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPreset(p)}
                  className={cn(
                    'h-9 rounded-md text-xs font-medium border transition-colors',
                    preset === p
                      ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                      : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Controls">
            <div className="p-4 space-y-4">
              <Slider label="gap" value={gap} min={0} max={40} onChange={setGap} />
              <Slider label="items" value={items} min={1} max={12} onChange={setItems} />
            </div>
          </Panel>

          <Caption step={items + gap} text={cfg.description} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['css-grid']} />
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
        <span className="text-[13px] font-medium">{label}</span>
        <span className="text-xs font-mono text-[hsl(var(--muted-foreground))]">{value}</span>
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
