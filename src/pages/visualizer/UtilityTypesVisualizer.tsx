import { useCallback, useState } from 'react';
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
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';
import { cn } from '../../lib/utils';

type Loc = 'input' | 'transformer' | 'output' | 'dropped';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  activeId: string | null;
}

type Util = 'Partial' | 'Required' | 'Pick' | 'Omit' | 'Record';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

const BASE = [
  it('id', 'id: string', 'input', 'primary'),
  it('name', 'name: string', 'input', 'primary'),
  it('email', 'email?: string', 'input', 'warning'),
  it('role', "role: 'admin' | 'user'", 'input', 'primary'),
];

function buildTimeline(util: Util): Frame[] {
  const start: Frame = {
    items: BASE,
    caption: `User has four properties. Apply ${util} and watch each one travel through the transformer.`,
    activeId: null,
  };
  const frames: Frame[] = [start];
  const push = (items: Item[], caption: string, activeId: string | null = null) =>
    frames.push({ items, caption, activeId });

  if (util === 'Partial') {
    push(
      [it('id', 'id: string', 'transformer', 'primary'), ...BASE.slice(1)],
      'id enters the mapping: { [K in keyof User]?: User[K] } - the ? modifier is ADDED.',
      'id',
    );
    push(
      [it('id', 'id?: string', 'output', 'success'), ...BASE.slice(1)],
      'id comes out optional.',
      'id',
    );
    push(
      [
        it('id', 'id?: string', 'output', 'success'),
        it('name', 'name?: string', 'output', 'success'),
        it('email', 'email?: string', 'output', 'success'),
        it('role', "role?: 'admin' | 'user'", 'output', 'success'),
      ],
      'All four pass through - every property is now optional. Perfect for update payloads: patchUser(id, changes: Partial<User>).',
    );
  } else if (util === 'Required') {
    push(
      [
        ...BASE.slice(0, 2),
        it('email', 'email?: string', 'transformer', 'warning'),
        BASE[3],
      ],
      'email (the only optional one) enters the mapping: { [K in keyof User]-?: User[K] } - the -? modifier REMOVES optionality.',
      'email',
    );
    push(
      [
        it('id', 'id: string', 'output', 'success'),
        it('name', 'name: string', 'output', 'success'),
        it('email', 'email: string (now required!)', 'output', 'success'),
        it('role', "role: 'admin' | 'user'", 'output', 'success'),
      ],
      'Everything required. Useful after validation: the parsed config has no missing fields.',
      'email',
    );
  } else if (util === 'Pick') {
    push(
      [
        it('id', 'id: string', 'transformer', 'primary'),
        it('name', 'name: string', 'transformer', 'primary'),
        BASE[2],
        BASE[3],
      ],
      "Pick<User, 'id' | 'name'> - only the named keys enter the transformer.",
      'id',
    );
    push(
      [
        it('id', 'id: string', 'output', 'success'),
        it('name', 'name: string', 'output', 'success'),
        it('email', 'email?: string', 'dropped', 'danger'),
        it('role', "role: 'admin' | 'user'", 'dropped', 'danger'),
      ],
      'id and name come through; email and role are dropped. Great for slim DTOs: a UserListItem that only needs id + name.',
    );
  } else if (util === 'Omit') {
    push(
      [
        BASE[0],
        BASE[1],
        it('email', 'email?: string', 'dropped', 'danger'),
        BASE[3],
      ],
      "Omit<User, 'email'> is Pick of everything EXCEPT the named keys - email is ejected.",
      'email',
    );
    push(
      [
        it('id', 'id: string', 'output', 'success'),
        it('name', 'name: string', 'output', 'success'),
        it('email', 'email?: string', 'dropped', 'danger'),
        it('role', "role: 'admin' | 'user'", 'output', 'success'),
      ],
      'The remaining three pass through unchanged. Omit is built as Pick<T, Exclude<keyof T, K>> - utilities compose.',
    );
  } else {
    push(
      [it('rec', 'string keys', 'transformer', 'primary')],
      'Record<string, User> builds a NEW shape from scratch: every string key maps to a User value.',
      'rec',
    );
    push(
      [it('rec', '{ [key: string]: User }', 'output', 'success')],
      'The output is an index signature - a dictionary of Users. Record<UserId, User> with a union key gives you an exhaustive map.',
      'rec',
    );
  }

  return frames;
}

const UTILS: Util[] = ['Partial', 'Required', 'Pick', 'Omit', 'Record'];

export function UtilityTypesVisualizer() {
  const [util, setUtil] = useState<Util>('Partial');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(util);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  const inZone = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  const sig: Record<Util, string> = {
    Partial: 'Partial<User>',
    Required: 'Required<User>',
    Pick: "Pick<User, 'id' | 'name'>",
    Omit: "Omit<User, 'email'>",
    Record: 'Record<string, User>',
  };

  return (
    <VisualizerShell
      title="Utility types"
      subtitle="Partial, Required, Pick, Omit, Record - property-by-property transformations you can watch."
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

      <div className="mt-4 flex flex-wrap gap-2">
        {UTILS.map((u) => (
          <button
            key={u}
            onClick={() => {
              setUtil(u);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 font-mono text-[12px] transition-colors focus-ring',
              util === u
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {u}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Code">
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-[hsl(var(--foreground))]">
              <code>{`interface User {\n  id: string;\n  name: string;\n  email?: string;\n  role: 'admin' | 'user';\n}\n\ntype Result = ${sig[util]};`}</code>
            </pre>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Utility types are mapped/conditional types shipped with TS. Partial<T> adds ? to every property (update payloads), Required<T> strips it, Pick<T, K> keeps only the listed keys, Omit<T, K> removes them (it's Pick + Exclude under the hood), and Record<K, V> builds a fresh keyed shape. They compose - e.g. Partial<Pick<User, 'name' | 'email'>> for a form that edits two optional fields - which keeps types DRY by deriving them from one source of truth." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Type transformer">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Type transformer" active={frame.activeId !== null} />
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="Input: User" direction="row" empty="-">
                  {inZone('input')}
                </FlowZone>
                <FlowZone
                  title={sig[util]}
                  hint="properties pass through one by one"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'transformer')}
                  empty="·"
                >
                  {inZone('transformer')}
                </FlowZone>
                <FlowZone
                  title="Output type"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'output' && i.id === frame.activeId)}
                  empty="empty"
                >
                  {inZone('output')}
                </FlowZone>
                <FlowZone title="Dropped" hint="not part of the result" direction="row" empty="nothing dropped">
                  {inZone('dropped')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
