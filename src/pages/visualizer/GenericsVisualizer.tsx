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
import { cn } from '../../lib/utils';

type Scenario = 'identity' | 'first' | 'prop';
type Loc = 'call' | 'gate' | 'tslot' | 'kslot' | 'ret';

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
  tHint: string;
  kHint: string;
  gateHint: string;
  retHint: string;
}

const SCENARIO_LABEL: Record<Scenario, string> = {
  identity: 'identity(42)',
  first: "first(['a', 'b'])",
  prop: "prop(user, key)",
};

const SOURCES: Record<Scenario, string[]> = {
  identity: [
    'function identity<T>(value: T): T {',
    '  return value;',
    '}',
    '',
    'const n = identity(42);',
    '// n: number',
  ],
  first: [
    'function first<T>(arr: T[]): T | undefined {',
    '  return arr[0];',
    '}',
    '',
    "const f = first(['a', 'b']);",
    '// f: string | undefined',
  ],
  prop: [
    'function prop<T, K extends keyof T>(',
    '  obj: T, key: K',
    '): T[K] {',
    '  return obj[key];',
    '}',
    '',
    "const user = { id: 1, name: 'Ada' };",
    "const ok = prop(user, 'name');",
    "const bad = prop(user, 'email'); // ✗",
  ],
};

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function makePush(frames: Frame[]) {
  return (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor ?? false,
      activeId: f.activeId !== undefined ? f.activeId : null,
      tHint: f.tHint ?? prev.tHint,
      kHint: f.kHint ?? prev.kHint,
      gateHint: f.gateHint ?? prev.gateHint,
      retHint: f.retHint ?? prev.retHint,
    });
  };
}

function buildIdentity(): Frame[] {
  const frames: Frame[] = [];
  const push = makePush(frames);
  frames.push({
    items: [it('arg', '42 : number', 'call', 'primary')],
    line: 5,
    caption:
      'identity(42) is called with no explicit type argument - the inference engine must discover T from the value. Press Step.',
    actor: false,
    activeId: null,
    tHint: 'T = ?',
    kHint: '',
    gateHint: '',
    retHint: 'declared: T',
  });
  push({
    line: 1,
    actor: true,
    activeId: 'arg',
    caption:
      'The inference engine lines the argument up against the parameter: 42 sits in the value: T position, so T must be number.',
  });
  push({
    items: [it('arg', '42 : number', 'tslot', 'primary')],
    line: 1,
    actor: true,
    activeId: 'arg',
    tHint: 'T = number',
    caption:
      '→ The number chip travels into the <T> slot - the engine binds T = number for this one call only.',
  });
  push({
    items: [it('arg', '42 : number', 'ret', 'primary')],
    line: 5,
    actor: true,
    activeId: 'arg',
    retHint: 'identity(42): number',
    caption:
      '→ The declared return type is T, so the binding propagates: the chip rides on into the return type. n is number.',
  });
  push({
    line: 6,
    caption:
      'Inference flowed argument → <T> → return type, all from the call site. A later call with a string re-binds T fresh.',
  });
  return frames;
}

function buildFirst(): Frame[] {
  const frames: Frame[] = [];
  const push = makePush(frames);
  frames.push({
    items: [it('arr', "['a','b'] : string[]", 'call', 'primary')],
    line: 5,
    caption:
      "first(['a', 'b']) is called. The parameter is declared arr: T[] - the engine must solve T from a pattern. Press Step.",
    actor: false,
    activeId: null,
    tHint: 'T = ?',
    kHint: '',
    gateHint: '',
    retHint: 'declared: T | undefined',
  });
  push({
    line: 1,
    actor: true,
    activeId: 'arr',
    caption:
      'The inference engine matches string[] against the declared shape T[] and starts unifying.',
  });
  push({
    items: [it('arr', "['a','b'] : string[]", 'tslot', 'primary')],
    line: 1,
    actor: true,
    activeId: 'arr',
    tHint: 'T = string (unwrapped from T[])',
    caption:
      '→ The chip travels into <T>: matching string[] against the pattern T[] unwraps the array, so T = string.',
  });
  push({
    items: [it('arr', "['a','b'] : string[]", 'ret', 'primary')],
    line: 5,
    actor: true,
    activeId: 'arr',
    retHint: 'first([...]): string | undefined',
    caption:
      '→ T propagates into the declared return T | undefined: the result is string | undefined (empty arrays exist!).',
  });
  push({
    line: 6,
    caption:
      'One inference at the call site flowed through parameter, type parameter and return type - no annotation, no any.',
  });
  return frames;
}

function buildProp(): Frame[] {
  const frames: Frame[] = [];
  const push = makePush(frames);
  const u = (loc: Loc) => it('u', 'user : { id; name }', loc, 'primary');
  const k = (loc: Loc) => it('k', "'name'", loc, 'neutral');
  const r = (loc: Loc) => it('r', 'string', loc, 'success');
  const b = (loc: Loc) => it('b', "'email'", loc, 'danger');

  frames.push({
    items: [u('call'), k('call')],
    line: 8,
    caption:
      "prop(user, 'name') - two type parameters: T from obj, K from key, with K constrained by extends keyof T. Press Step.",
    actor: false,
    activeId: null,
    tHint: 'T = ?',
    kHint: 'K = ?',
    gateHint: 'keyof T = ? (waiting on T)',
    retHint: 'declared: T[K]',
  });
  push({
    line: 2,
    actor: true,
    activeId: 'u',
    caption: 'First binding: the inference engine matches user against obj: T.',
  });
  push({
    items: [u('tslot'), k('call')],
    line: 1,
    actor: true,
    activeId: 'u',
    tHint: 'T = { id: number; name: string }',
    gateHint: "keyof T = 'id' | 'name'",
    caption:
      "→ user's type travels into <T>. The constraint gate immediately learns keyof T = 'id' | 'name'.",
  });
  push({
    line: 8,
    actor: true,
    activeId: 'k',
    caption:
      "Second argument: the literal 'name' must pass the constraint gate before it may bind K.",
  });
  push({
    items: [u('tslot'), k('gate')],
    line: 1,
    actor: true,
    activeId: 'k',
    caption:
      "→ Gate check: is 'name' assignable to 'id' | 'name'? Yes - the constraint is satisfied.",
  });
  push({
    items: [u('tslot'), k('kslot')],
    line: 2,
    actor: true,
    activeId: 'k',
    kHint: "K = 'name'",
    caption: "→ 'name' passes through the gate and binds K = 'name'.",
  });
  push({
    items: [u('tslot'), k('kslot'), r('tslot')],
    line: 3,
    actor: true,
    activeId: 'r',
    caption:
      "The return type T[K] evaluates: the engine looks key 'name' up inside T and extracts its property type - string.",
  });
  push({
    items: [u('tslot'), k('kslot'), r('ret')],
    line: 8,
    actor: true,
    activeId: 'r',
    retHint: "prop(user, 'name'): string",
    caption:
      '→ string travels into the return zone. The caller gets the precise property type - not unknown, not any.',
  });
  push({
    items: [u('tslot'), k('kslot'), r('ret'), b('call')],
    line: 9,
    actor: true,
    activeId: 'b',
    caption:
      "Second call: prop(user, 'email'). The key chip heads for the same constraint gate.",
  });
  push({
    items: [u('tslot'), k('kslot'), r('ret'), b('gate')],
    line: 1,
    actor: true,
    activeId: 'b',
    caption:
      "→ Gate check: is 'email' assignable to keyof T = 'id' | 'name'? No such key exists on T.",
  });
  push({
    items: [u('tslot'), k('kslot'), r('ret'), b('call')],
    line: 9,
    actor: true,
    activeId: 'b',
    caption:
      '✗ Bounced! Compile error: Argument of type \'"email"\' is not assignable to parameter of type \'"id" | "name"\'. The typo never reaches runtime.',
  });
  push({
    caption:
      'That is the generics payoff: relationships (T in, T[K] out) plus constraints turn invalid calls into compile errors at zero runtime cost.',
  });
  return frames;
}

export function GenericsVisualizer() {
  const timelines = useMemo(
    () => ({ identity: buildIdentity(), first: buildFirst(), prop: buildProp() }),
    [],
  );
  const [scenario, setScenario] = useState<Scenario>('identity');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const timeline = timelines[scenario];
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);

  const frame = timeline[Math.min(step, timeline.length - 1)];
  const inZone = (loc: Loc) => frame.items.filter((i) => i.loc === loc);
  const renderItems = (loc: Loc) =>
    inZone(loc).map((i) => (
      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
        {i.label}
      </FlowItem>
    ));
  const zoneActive = (loc: Loc) =>
    frame.activeId !== null && inZone(loc).some((i) => i.id === frame.activeId);

  return (
    <VisualizerShell
      title="Generics & inference"
      subtitle="Watch the inference engine carry an argument's type from the call site into the <T> slot, through constraints, and out to the return type."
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

      <div className="mt-4 flex flex-wrap gap-1.5">
        {(Object.keys(SCENARIO_LABEL) as Scenario[]).map((s) => (
          <button
            key={s}
            onClick={() => {
              setScenario(s);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'rounded-md border px-3 py-1.5 font-mono text-[12px] transition-colors',
              scenario === s
                ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))]'
                : 'border-[hsl(var(--border-soft))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
            )}
          >
            {SCENARIO_LABEL[s]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={SOURCES[scenario]} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Generics let a function capture the relationship between its inputs and outputs with a type parameter instead of falling back to any. TypeScript infers the type argument from the call site - identity(42) binds T = number with no annotation - and that binding flows through to the return type. Constraints like K extends keyof T restrict what callers may pass, so invalid keys become compile errors while valid ones get precise result types such as T[K]." />
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Type inference">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="inference engine" active={frame.actor} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">
                  pulsing = the engine infers this step
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <FlowZone
                  title="Call site"
                  hint={SCENARIO_LABEL[scenario]}
                  minH="min-h-[52px]"
                  highlight={zoneActive('call')}
                  empty="arguments consumed"
                >
                  {renderItems('call')}
                </FlowZone>

                {scenario === 'prop' && (
                  <FlowZone
                    title="Constraint gate · K extends keyof T"
                    hint={frame.gateHint}
                    minH="min-h-[52px]"
                    highlight={zoneActive('gate')}
                    empty="no key under inspection"
                  >
                    {renderItems('gate')}
                  </FlowZone>
                )}

                <div
                  className={cn(
                    'grid gap-3',
                    scenario === 'prop' && 'sm:grid-cols-2',
                  )}
                >
                  <FlowZone
                    title="<T> slot"
                    hint={frame.tHint}
                    minH="min-h-[52px]"
                    highlight={zoneActive('tslot')}
                    empty="unbound"
                  >
                    {renderItems('tslot')}
                  </FlowZone>
                  {scenario === 'prop' && (
                    <FlowZone
                      title="<K> slot"
                      hint={frame.kHint}
                      minH="min-h-[52px]"
                      highlight={zoneActive('kslot')}
                      empty="unbound"
                    >
                      {renderItems('kslot')}
                    </FlowZone>
                  )}
                </div>

                <FlowZone
                  title="Return type"
                  hint={frame.retHint}
                  minH="min-h-[52px]"
                  highlight={zoneActive('ret')}
                  empty="not computed yet"
                >
                  {renderItems('ret')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
