import { useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

type Direction = 'row' | 'row-reverse' | 'column' | 'column-reverse';
type Justify = 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
type Align = 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';

export function FlexboxVisualizer() {
  const [direction, setDirection] = useState<Direction>('row');
  const [justify, setJustify] = useState<Justify>('flex-start');
  const [align, setAlign] = useState<Align>('stretch');
  const [gap, setGap] = useState(12);
  const [wrap, setWrap] = useState(false);
  const [items, setItems] = useState(3);

  return (
    <VisualizerShell
      title="Flexbox"
      subtitle="Adjust the parent properties and watch items rearrange in real time."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Panel title="Preview">
            <div
              style={{
                display: 'flex',
                flexDirection: direction,
                justifyContent: justify,
                alignItems: align,
                gap,
                flexWrap: wrap ? 'wrap' : 'nowrap',
                minHeight: 280,
              }}
              className="p-4 bg-[hsl(var(--surface-muted))] border-y border-[hsl(var(--border-soft))]"
            >
              {Array.from({ length: items }, (_, i) => (
                <div
                  key={i}
                  className="bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] px-4 py-3 rounded-md text-sm font-medium grid place-items-center transition-all"
                  style={{
                    minWidth: 60,
                    minHeight: 60,
                    // Demonstrate stretch on cross axis: alignItems=stretch + no height = fill
                    height: align === 'stretch' ? 'auto' : 60,
                  }}
                >
                  {i + 1}
                </div>
              ))}
            </div>
            <pre className="p-4 text-[12.5px] font-mono leading-relaxed bg-[hsl(var(--surface))]">
{`.parent {
  display: flex;
  flex-direction: ${direction};
  justify-content: ${justify};
  align-items: ${align};
  gap: ${gap}px;
  flex-wrap: ${wrap ? 'wrap' : 'nowrap'};
}`}
            </pre>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Container properties">
            <div className="p-4 space-y-4">
              <Choice
                label="flex-direction"
                value={direction}
                options={['row', 'row-reverse', 'column', 'column-reverse']}
                onChange={setDirection}
              />
              <Choice
                label="justify-content (main axis)"
                value={justify}
                options={['flex-start', 'flex-end', 'center', 'space-between', 'space-around', 'space-evenly']}
                onChange={setJustify}
              />
              <Choice
                label="align-items (cross axis)"
                value={align}
                options={['flex-start', 'flex-end', 'center', 'stretch', 'baseline']}
                onChange={setAlign}
              />
              <Slider label="gap" value={gap} min={0} max={48} onChange={setGap} />
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium">flex-wrap</span>
                <button
                  onClick={() => setWrap((w) => !w)}
                  className={cn(
                    'h-8 px-3 rounded-md text-xs font-medium border',
                    wrap
                      ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                      : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))]',
                  )}
                >
                  {wrap ? 'wrap' : 'nowrap'}
                </button>
              </div>
              <Slider label="items" value={items} min={1} max={8} onChange={setItems} />
            </div>
          </Panel>
          <Caption
            step={items}
            text="Flex parent decides axis + alignment + wrapping. Children take a slice of the main axis based on flex-grow / shrink / basis."
          />
          <InterviewAnswer text={VISUALIZER_ANSWERS.flexbox} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1.5">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={cn(
              'h-7 px-2.5 rounded text-[12px] font-medium border transition-colors',
              value === opt
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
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
