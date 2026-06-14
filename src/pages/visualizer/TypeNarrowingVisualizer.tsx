import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import {
  Actor,
  Caption,
  FlowBoard,
  FlowItem,
  FlowZone,
  InterviewAnswer,
  Panel,
  ProgressBar,
  SourceView,
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';

type Loc = 'union' | 'narrowed';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  line: number | null;
  caption: string;
  actor: boolean;
  activeId: string | null;
  narrowHint: string;
}

const SOURCE_LINES = [
  'function format(value: string | number | null) {',
  '  if (value === null) {',
  "    return 'nothing';",
  '  }',
  "  if (typeof value === 'string') {",
  '    return value.toUpperCase();',
  '  }',
  '  return value.toFixed(2);',
  '}',
];

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

const STR = (loc: Loc) => it('t-str', 'string', loc, 'primary');
const NUM = (loc: Loc) => it('t-num', 'number', loc, 'success');
const NUL = (loc: Loc) => it('t-nul', 'null', loc, 'warning');

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor ?? false,
      activeId: f.activeId !== undefined ? f.activeId : null,
      narrowHint: f.narrowHint ?? prev.narrowHint,
    });
  };

  frames.push({
    items: [STR('union'), NUM('union'), NUL('union')],
    line: 1,
    caption:
      'format() begins. The parameter is declared string | number | null - three possible types sit in the union. Press Step.',
    actor: false,
    activeId: null,
    narrowHint: 'nothing yet',
  });

  push({
    line: 2,
    actor: true,
    activeId: 't-nul',
    caption:
      'Control-flow analysis reaches the guard `value === null` and tests the null arm of the union.',
  });
  push({
    items: [NUL('narrowed')],
    line: 3,
    actor: true,
    activeId: 't-nul',
    narrowHint: 'value: null',
    caption:
      'Inside the true branch the === null check proved value is null - watch null travel to the narrowed zone while string and number are eliminated from this branch.',
  });
  push({
    items: [STR('union'), NUM('union')],
    line: 4,
    actor: true,
    caption:
      'The true branch returned, so past the if statement null can never appear again. Control-flow analysis deletes it for good: value is string | number.',
    narrowHint: 'value: string | number',
  });
  push({
    line: 5,
    actor: true,
    activeId: 't-str',
    caption:
      "Next guard: typeof value === 'string'. The analyzer tests the string arm of what is left.",
  });
  push({
    items: [NUM('union'), STR('narrowed')],
    line: 6,
    actor: true,
    activeId: 't-str',
    narrowHint: 'value: string',
    caption:
      'The typeof guard sent string into the narrowed zone - .toUpperCase() type-checks here. number is eliminated inside this branch only.',
  });
  push({
    items: [NUM('narrowed')],
    line: 8,
    actor: true,
    activeId: 't-num',
    narrowHint: 'value: number',
    caption:
      'No guard needed on the final line: with null and string removed by the earlier returns, elimination leaves exactly number - .toFixed(2) is safe.',
  });
  push({
    items: [NUM('narrowed')],
    line: 9,
    actor: false,
    narrowHint: 'value: number',
    caption:
      'Done. Narrowing is positional: each branch saw a different type for the same variable, all proven from plain runtime checks - no casts.',
  });

  return frames;
}

export function TypeNarrowingVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);

  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);

  const frame = timeline[step];
  const renderItems = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="Type narrowing"
      subtitle="Step through guards on a string | number | null parameter. Eliminated arms vanish; the surviving type physically travels to the narrowed zone."
      actions={
        <StepControls
          step={step}
          totalSteps={timeline.length - 1}
          playing={playing}
          setStep={setStep}
          setPlaying={setPlaying}
          reset={reset}
        />
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={SOURCE_LINES} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Type narrowing is TypeScript's control-flow analysis refining a union to a smaller set of types based on runtime checks it can prove - typeof, equality with null, in, instanceof, and discriminant checks. Inside the true branch of a guard the variable takes the narrowed type, and after an early return the eliminated arms never come back. This means each branch can safely use members specific to one arm of the union, with zero casts and zero runtime cost." />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Control-flow analysis">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="control-flow analysis" active={frame.actor} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = the checker narrows this step
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone
                  title="Possible types of `value`"
                  hint="the union, before guards"
                  direction="col"
                  minH="min-h-[160px]"
                  empty="all arms eliminated"
                >
                  {renderItems('union')}
                </FlowZone>
                <FlowZone
                  title="Narrowed at current line"
                  hint={frame.narrowHint}
                  direction="col"
                  minH="min-h-[160px]"
                  highlight={frame.items.some(
                    (i) => i.loc === 'narrowed' && i.id === frame.activeId,
                  )}
                  empty="no guard proved anything yet"
                >
                  {renderItems('narrowed')}
                </FlowZone>
              </div>

              <p className="mt-3 text-[11px] text-[hsl(var(--subtle-foreground))]">
                Chips that fade out were eliminated by the active guard - they only
                exist again where control flow allows them.
              </p>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
