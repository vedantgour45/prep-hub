import { useCallback, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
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

type Loc = 'call' | 'global' | 'undef' | 'user' | 'admin' | 'inst' | 'arrow';
type ActorId = 'engine' | 'rule' | null;
type Mode = 'default' | 'implicit' | 'lost' | 'explicit' | 'new' | 'arrow';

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
  actor: ActorId;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({ id, label, loc, tone });

// Copy of the reference push helper: unset fields inherit from the previous frame.
function makeTimeline(firstCaption: string) {
  const frames: Frame[] = [
    { items: [], line: null, caption: firstCaption, actor: null, activeId: null },
  ];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      line: f.line !== undefined ? f.line : null,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };
  return { frames, push };
}

function buildDefault(strict: boolean): Frame[] {
  const o = strict ? 1 : 0; // 'use strict'; shifts every line down by one
  const tone: FlowTone = strict ? 'danger' : 'warning';
  const { frames, push } = makeTimeline('A plain function call. Press Step to watch where `this` lands.');
  const call = it('call', 'greet()', 'call', 'neutral');
  push({ items: [call], line: 5 + o, actor: 'engine', activeId: 'call', caption: 'The engine pushes greet(). Look at the call site: nothing left of the parentheses - no dot, no .call, no new.' });
  push({ items: [call, it('this', 'this → ?', 'call', tone)], line: 2 + o, actor: 'rule', activeId: 'this', caption: 'The body reads `this`, so the engine resolves it from the CALL SITE. Only the DEFAULT binding rule matches here.' });
  push({
    items: [call, it('this', 'this', strict ? 'undef' : 'global', tone)],
    line: 2 + o, actor: 'rule', activeId: 'this',
    caption: strict
      ? "'use strict' removes the fallback: the `this` chip lands on plain undefined - this.x would throw a TypeError instead of silently going global."
      : 'Sloppy mode: the default rule falls back to globalThis - the chip travels there. Writing this.x here would pollute the global object.',
  });
  push({
    items: [it('this', 'this', strict ? 'undef' : 'global', tone)], actor: 'engine',
    caption: strict
      ? 'greet returns undefined and pops. Strict mode turned a silent global leak into a loud error.'
      : "greet returns globalThis and pops. Flip the 'use strict' badge above to see the safer behaviour.",
  });
  return frames;
}

function buildImplicit(): Frame[] {
  const { frames, push } = makeTimeline('A method call through a dot. Press Step.');
  const call = it('call', 'user.greet()', 'call', 'neutral');
  push({ items: [call], line: 8, actor: 'engine', activeId: 'call', caption: 'The engine pushes user.greet(). This call site HAS a receiver: user, just left of the dot.' });
  push({ items: [call, it('this', 'this → ?', 'call', 'primary')], line: 4, actor: 'rule', activeId: 'this', caption: 'The body reads `this`. The IMPLICIT rule wins because something sits left of the dot at the call site.' });
  push({ items: [call, it('this', 'this', 'user', 'primary')], line: 4, actor: 'rule', activeId: 'this', caption: "Watch the `this` chip fly to the object left of the dot. That's the entire rule - look left of the dot." });
  push({ items: [it('this', 'this', 'user', 'primary')], line: 4, actor: 'engine', caption: "this.name reads user.name → 'Sam'. The same function attached to another object would see THAT object instead." });
  return frames;
}

function buildLost(): Frame[] {
  const { frames, push } = makeTimeline('The classic bug: detaching a method from its object.');
  push({ items: [it('fn', 'greet [Function]', 'user', 'danger')], line: 3, actor: 'engine', activeId: 'fn', caption: 'Setup: greet lives on user. Right now user.greet() would work fine.' });
  push({ items: [it('fn', 'greet [Function]', 'call', 'danger')], line: 6, actor: 'engine', activeId: 'fn', caption: 'const g = user.greet copies the bare FUNCTION VALUE. Watch it travel - the user receiver stays behind. Functions never remember their owner.' });
  push({ items: [it('fn', 'greet [Function]', 'call', 'danger'), it('call', 'g()', 'call', 'neutral')], line: 7, actor: 'engine', activeId: 'call', caption: 'g() is now a PLAIN call: nothing left of the parentheses.' });
  push({ items: [it('fn', 'greet [Function]', 'call', 'danger'), it('call', 'g()', 'call', 'neutral'), it('this', 'this → ?', 'call', 'danger')], line: 3, actor: 'rule', activeId: 'this', caption: 'Resolve `this`: the implicit rule needs a dot at the CALL SITE - there is none. Only the DEFAULT rule matches.' });
  push({ items: [it('fn', 'greet [Function]', 'call', 'danger'), it('this', 'this', 'global', 'danger')], line: 7, actor: 'rule', activeId: 'this', caption: '`this` falls back to globalThis (undefined in strict) - this.name is undefined. The same bug bites setTimeout(user.greet, 1000) and onClick={obj.method}.' });
  return frames;
}

function buildExplicit(): Frame[] {
  const { frames, push } = makeTimeline('call() points `this` anywhere; bind() padlocks it.');
  const c1 = it('c1', 'greet.call(admin)', 'call', 'neutral');
  push({ items: [c1], line: 4, actor: 'engine', activeId: 'c1', caption: 'The engine pushes greet.call(admin).' });
  push({ items: [c1, it('this', 'this → ?', 'call', 'primary')], line: 1, actor: 'rule', activeId: 'this', caption: "EXPLICIT rule: .call's FIRST ARGUMENT is the `this` value. No dot required." });
  push({ items: [c1, it('this', 'this', 'admin', 'primary')], line: 4, actor: 'rule', activeId: 'this', caption: "`this` flies straight to admin → greet returns 'Root'. apply() works identically with an args array." });
  push({ items: [it('this', 'this', 'admin', 'primary'), it('lock', 'bound · locked', 'admin', 'warning')], line: 5, actor: 'engine', activeId: 'lock', caption: '.bind(admin) calls nothing - it returns a NEW function whose `this` is permanently padlocked to admin.' });
  push({ items: [it('this', 'this', 'admin', 'primary'), it('lock', 'bound · locked', 'admin', 'warning'), it('c2', "bound.call({ name: 'Eve' })", 'call', 'neutral')], line: 6, actor: 'engine', activeId: 'c2', caption: 'Now we try to re-point the bound function at a different object…' });
  push({ items: [it('this', 'this', 'admin', 'primary'), it('lock', 'bound · locked', 'admin', 'warning')], line: 6, actor: 'rule', activeId: 'this', caption: "…and it BOUNCES OFF the padlock. A bound `this` can never be re-pointed - not by call, apply, or a second bind. Still 'Root'." });
  return frames;
}

function buildNew(): Frame[] {
  const { frames, push } = makeTimeline('The `new` operator manufactures its own receiver.');
  const call = it('call', 'new Counter()', 'call', 'neutral');
  push({ items: [call], line: 5, actor: 'engine', activeId: 'call', caption: 'The engine pushes new Counter(). The `new` keyword takes top precedence among the binding rules.' });
  push({ items: [call, it('this', 'this → ?', 'call', 'primary')], line: 2, actor: 'rule', activeId: 'this', caption: "Counter's body uses `this` - resolved from the call site, where the NEW rule matches." });
  push({ items: [call, it('this', 'this → ?', 'call', 'primary'), it('obj', '{} · fresh object', 'inst', 'success')], line: 5, actor: 'rule', activeId: 'obj', caption: '`new` FIRST creates a brand-new empty object, linked to Counter.prototype. Watch it appear.' });
  push({ items: [call, it('this', 'this', 'inst', 'primary'), it('obj', '{} · fresh object', 'inst', 'success')], line: 2, actor: 'rule', activeId: 'this', caption: 'Then `this` lands on the freshly created object - before the body runs. No dot, no call() needed.' });
  push({ items: [call, it('this', 'this', 'inst', 'primary'), it('obj', '{} · fresh object', 'inst', 'success'), it('prop', 'count: 0', 'inst', 'neutral')], line: 2, actor: 'engine', activeId: 'prop', caption: 'The body executes: this.count = 0 writes a property onto the new object.' });
  push({ items: [it('this', 'this', 'inst', 'primary'), it('obj', '{} · fresh object', 'inst', 'success'), it('prop', 'count: 0', 'inst', 'neutral')], line: 5, actor: 'engine', caption: 'Counter returns nothing, so `new` implicitly returns the new object - c is { count: 0 }.' });
  return frames;
}

function buildArrow(): Frame[] {
  const { frames, push } = makeTimeline("Arrow functions don't bind `this` - they inherit it.");
  const c1 = it('c1', 'user.greet()', 'call', 'neutral');
  push({ items: [c1], line: 11, actor: 'engine', activeId: 'c1', caption: 'The engine pushes user.greet() - an ordinary method call.' });
  push({ items: [c1, it('this', 'this (greet)', 'call', 'primary')], line: 11, actor: 'rule', activeId: 'this', caption: "Resolve greet's `this` from the call site: user sits left of the dot → implicit rule." });
  push({ items: [c1, it('this', 'this (greet)', 'user', 'primary')], line: 7, actor: 'rule', activeId: 'this', caption: "greet's `this` lands on user. Now greet's body calls inner()." });
  push({ items: [c1, it('this', 'this (greet)', 'user', 'primary'), it('c2', 'inner()', 'call', 'neutral')], line: 7, actor: 'engine', activeId: 'c2', caption: 'inner() is a PLAIN call - by every rule so far its `this` should fall back to globalThis…' });
  push({ items: [c1, it('this', 'this (greet)', 'user', 'primary'), it('c2', 'inner()', 'call', 'neutral'), it('probe', 'this → ?', 'arrow', 'warning')], line: 5, actor: 'rule', activeId: 'probe', caption: '…but inner is an ARROW. Arrows have NO own `this` - there is no binding to create. The engine looks `this` up like any normal variable.' });
  push({ items: [c1, it('this', 'this (greet)', 'user', 'primary'), it('c2', 'inner()', 'call', 'neutral'), it('probe', 'this (inherited)', 'user', 'warning')], line: 5, actor: 'rule', activeId: 'probe', caption: "Watch the lookup HOP to the enclosing scope: it finds greet's `this`, which is user. One lexical hop, fixed at write time." });
  push({ items: [it('this', 'this (greet)', 'user', 'primary'), it('probe', 'this (inherited)', 'user', 'warning')], line: 5, actor: 'engine', caption: "this.name → 'Sam'. Arrows are perfect for callbacks INSIDE methods - and wrong AS methods, where they'd inherit the module's `this`." });
  return frames;
}

interface ZoneDef { loc: Loc; title: string; hint?: string }

const SCENARIOS: Record<Mode, { label: string; desc: string; zones: ZoneDef[]; source: (strict: boolean) => string[]; build: (strict: boolean) => Frame[] }> = {
  default: {
    label: 'Default call', desc: 'greet() - nothing left of the parens',
    zones: [
      { loc: 'global', title: 'globalThis', hint: 'sloppy-mode fallback' },
      { loc: 'undef', title: 'undefined', hint: 'strict-mode result' },
    ],
    source: (strict) => (strict ? ["'use strict';"] : []).concat(['function greet() {', '  return this;', '}', '', 'greet(); // plain call']),
    build: buildDefault,
  },
  implicit: {
    label: 'Implicit (dot)', desc: 'user.greet() - look left of the dot',
    zones: [
      { loc: 'user', title: 'user object', hint: "{ name: 'Sam', greet }" },
      { loc: 'global', title: 'globalThis', hint: 'not consulted' },
    ],
    source: () => ['const user = {', "  name: 'Sam',", '  greet() {', '    return this.name;', '  },', '};', '', 'user.greet(); // look left of the dot'],
    build: buildImplicit,
  },
  lost: {
    label: 'Lost binding', desc: 'const g = user.greet; g()',
    zones: [
      { loc: 'user', title: 'user object', hint: "{ name: 'Sam', greet }" },
      { loc: 'global', title: 'globalThis', hint: 'the fallback trap' },
    ],
    source: () => ['const user = {', "  name: 'Sam',", '  greet() { return this.name; },', '};', '', 'const g = user.greet;', 'g(); // undefined - binding lost!'],
    build: buildLost,
  },
  explicit: {
    label: 'call / bind', desc: 'greet.call(admin), bind locks it',
    zones: [
      { loc: 'admin', title: 'admin object', hint: "{ name: 'Root' }" },
      { loc: 'global', title: 'globalThis', hint: 'never consulted' },
    ],
    source: () => ['function greet() { return this.name; }', "const admin = { name: 'Root' };", '', "greet.call(admin);           // 'Root'", 'const bound = greet.bind(admin);', "bound.call({ name: 'Eve' }); // still 'Root'"],
    build: buildExplicit,
  },
  new: {
    label: 'new', desc: 'new Counter() - fresh object',
    zones: [
      { loc: 'inst', title: 'new instance', hint: 'born this call' },
      { loc: 'global', title: 'globalThis', hint: 'not involved' },
    ],
    source: () => ['function Counter() {', '  this.count = 0;', '}', '', 'const c = new Counter();'],
    build: buildNew,
  },
  arrow: {
    label: 'Arrow fn', desc: 'arrow inside a method inherits',
    zones: [
      { loc: 'arrow', title: 'arrow scope', hint: 'no own this' },
      { loc: 'user', title: 'user object', hint: "{ name: 'Sam' }" },
      { loc: 'global', title: 'globalThis', hint: 'not consulted' },
    ],
    source: () => ['const user = {', "  name: 'Sam',", '  greet() {', '    const inner = () => {', '      return this.name;', '    };', '    return inner();', '  },', '};', '', 'user.greet();'],
    build: buildArrow,
  },
};

export function ThisBindingVisualizer() {
  const [mode, setMode] = useState<Mode>('default');
  const [strict, setStrict] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const sc = SCENARIOS[mode];
  const timeline = useMemo(() => sc.build(strict), [sc, strict]);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);

  const frame = timeline[step];
  const inZone = (loc: Loc) => frame.items.filter((i) => i.loc === loc);
  const renderItems = (loc: Loc) =>
    inZone(loc).map((i) => (
      <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
        {i.id === 'lock' ? (
          <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" />{i.label}</span>
        ) : (
          i.label
        )}
      </FlowItem>
    ));
  const zoneActive = (loc: Loc) => inZone(loc).some((i) => i.id === frame.activeId);

  return (
    <VisualizerShell
      title="this binding"
      subtitle="Six call sites, four rules. The `this` chip physically travels to whichever object the rule picks."
      actions={
        <StepControls step={step} totalSteps={timeline.length - 1} playing={playing} setStep={setStep} setPlaying={setPlaying} reset={reset} />
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {(Object.keys(SCENARIOS) as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => { setMode(m); setStep(0); setPlaying(false); }}
            title={SCENARIOS[m].desc}
            className={cn(
              'rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors',
              mode === m
                ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))]'
                : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
            )}
          >
            {SCENARIOS[m].label}
          </button>
        ))}
        {mode === 'default' && (
          <button
            onClick={() => { setStrict((s) => !s); setStep(0); setPlaying(false); }}
            className={cn(
              'ml-auto rounded-md border px-2.5 py-1.5 font-mono text-[11px] transition-colors',
              strict
                ? 'border-[hsl(var(--danger)/0.45)] bg-[hsl(var(--danger)/0.1)] text-[hsl(var(--danger))]'
                : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            'use strict' {strict ? 'ON' : 'OFF'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Source">
            <SourceView lines={sc.source(strict)} activeLine={frame.line} />
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="`this` is resolved at call time from the call site, not from where the function is defined. In precedence order: `new` binds it to a freshly created object; explicit call/apply/bind binds it to the given argument (and bind locks it permanently); implicit binding uses the object left of the dot; a plain call falls back to globalThis, or undefined in strict mode. Arrow functions are the exception - they have no own `this` and inherit it lexically from the enclosing scope. The classic bug is losing the implicit binding by detaching a method, e.g. const g = obj.m; g()." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Binding board">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="JS engine" active={frame.actor === 'engine'} />
                <Actor label="Binding rule" active={frame.actor === 'rule'} />
                <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">pulsing = who acts this step</span>
              </div>
              <FlowZone title="Call site" hint="where this is decided" direction="row" minH="min-h-[64px]" highlight={zoneActive('call')} empty="nothing executing">
                {renderItems('call')}
              </FlowZone>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {sc.zones.map((z) => (
                  <FlowZone key={z.loc} title={z.title} hint={z.hint} direction="row" minH="min-h-[64px]" highlight={zoneActive(z.loc)} empty="-">
                    {renderItems(z.loc)}
                  </FlowZone>
                ))}
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
