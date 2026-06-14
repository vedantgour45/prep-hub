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

type Loc = 'pending' | 'gate1' | 'gate2' | 'gate3' | 'serverState' | 'urlState' | 'localState' | 'globalState';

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
  gate: 0 | 1 | 2 | 3;
}

interface StateCase {
  id: string;
  label: string;
  tone: FlowTone;
  frames: Frame[];
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function mkCase(
  id: string,
  label: string,
  tone: FlowTone,
  path: { home: Loc; answers: string[]; final: string },
): StateCase {
  const frames: Frame[] = [];
  frames.push({
    items: [it(id, label, 'pending', tone)],
    caption: `Where should "${label}" live? Walk it through the gates.`,
    activeId: id,
    gate: 0,
  });
  frames.push({
    items: [it(id, label, 'gate1', tone)],
    caption: `Gate 1 - does the SERVER own it? ${path.answers[0]}`,
    activeId: id,
    gate: 1,
  });
  if (path.home === 'serverState') {
    frames.push({
      items: [it(id, `${label} → React Query / SWR`, 'serverState', tone)],
      caption: path.final,
      activeId: id,
      gate: 1,
    });
    return { id, label, tone, frames };
  }
  frames.push({
    items: [it(id, label, 'gate2', tone)],
    caption: `Gate 2 - should it survive refresh / be shareable via URL? ${path.answers[1]}`,
    activeId: id,
    gate: 2,
  });
  if (path.home === 'urlState') {
    frames.push({
      items: [it(id, `${label} → URL params`, 'urlState', tone)],
      caption: path.final,
      activeId: id,
      gate: 2,
    });
    return { id, label, tone, frames };
  }
  frames.push({
    items: [it(id, label, 'gate3', tone)],
    caption: `Gate 3 - does more than ONE distant component need it? ${path.answers[2] ?? ''}`,
    activeId: id,
    gate: 3,
  });
  frames.push({
    items: [
      it(
        id,
        `${label} → ${path.home === 'localState' ? 'useState' : 'Zustand / Redux'}`,
        path.home,
        tone,
      ),
    ],
    caption: path.final,
    activeId: id,
    gate: 3,
  });
  return { id, label, tone, frames };
}

const CASES: StateCase[] = [
  mkCase('api', 'API product list', 'primary', {
    home: 'serverState',
    answers: ['YES - it comes from and is owned by the backend.'],
    final:
      '→ Server state. Use React Query/SWR/RTK Query: you get caching, deduplication, revalidation, and loading states for free. Putting it in Redux means re-implementing all of that by hand.',
  }),
  mkCase('filters', 'search filters', 'warning', {
    home: 'urlState',
    answers: [
      'No - the user composed them in this session.',
      'YES - a filtered view should be linkable and survive refresh.',
    ],
    final:
      '→ URL state (searchParams). Shareable links, working back-button, refresh-proof. If a colleague can ask "send me what you\'re seeing", it belongs in the URL.',
  }),
  mkCase('modal', 'modal open/closed', 'success', {
    home: 'localState',
    answers: [
      'No.',
      'No - a reopened tab should not restore a modal.',
      'No - only the component that opens it cares.',
    ],
    final:
      '→ Local useState, co-located with the component. The most common mistake is globalizing this - then every modal toggle re-renders through the store.',
  }),
  mkCase('cart', 'cart items', 'danger', {
    home: 'globalState',
    answers: [
      'Partially - but the in-progress cart is client-composed.',
      'Nice-to-have - persistence via localStorage, not the URL.',
      'YES - header badge, cart page, and checkout all read it.',
    ],
    final:
      '→ Global client store (Zustand/Redux) with a persistence middleware. Many distant readers + frequent updates = selector-based store subscriptions.',
  }),
  mkCase('user', 'auth user', 'neutral', {
    home: 'serverState',
    answers: ['YES - the session is validated and owned by the server.'],
    final:
      '→ Server state (a session query) - often exposed through context for convenience. The server is the source of truth; the client only caches it.',
  }),
];

export function StateDecisionVisualizer() {
  const [caseIdx, setCaseIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = CASES[caseIdx].frames;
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

  const GATES: { loc: Loc; q: string; n: 1 | 2 | 3 }[] = [
    { loc: 'gate1', q: '1 · Does the server own it?', n: 1 },
    { loc: 'gate2', q: '2 · Survive refresh / shareable?', n: 2 },
    { loc: 'gate3', q: '3 · Many distant readers?', n: 3 },
  ];

  return (
    <VisualizerShell
      title="Where does state live?"
      subtitle="Server state, URL state, local state, global store - route each piece through three questions."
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
        {CASES.map((c, i) => (
          <button
            key={c.id}
            onClick={() => {
              setCaseIdx(i);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-[12px] font-medium transition-colors focus-ring',
              caseIdx === i
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Classify state by kind, then pick the right home: server state (API data) belongs in a fetching cache like React Query - not Redux, which forces manual invalidation; URL state (filters, pagination, tabs) belongs in searchParams so links and refresh work; component-scoped UI state stays in local useState, co-located; and only state read by many distant components with frequent updates earns a global store with selector subscriptions. Most 'state management messes' are one kind of state living in the wrong home." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Decision gates">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Decision flow" active={frame.activeId !== null} />
              </div>
              <FlowZone title="Unclassified" direction="row" minH="min-h-[46px]" empty="pick a case above">
                {inZone('pending')}
              </FlowZone>
              <div className="mt-2.5 flex flex-col gap-2.5">
                {GATES.map((g) => (
                  <FlowZone
                    key={g.loc}
                    title={g.q}
                    direction="row"
                    minH="min-h-[46px]"
                    highlight={frame.gate === g.n && frame.items.some((i) => i.loc === g.loc)}
                    empty="·"
                  >
                    {inZone(g.loc)}
                  </FlowZone>
                ))}
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <FlowZone title="🏠 React Query / SWR" hint="server state" direction="col" minH="min-h-[56px]" empty="·">
                  {inZone('serverState')}
                </FlowZone>
                <FlowZone title="🏠 URL params" hint="shareable state" direction="col" minH="min-h-[56px]" empty="·">
                  {inZone('urlState')}
                </FlowZone>
                <FlowZone title="🏠 useState (local)" hint="co-located UI state" direction="col" minH="min-h-[56px]" empty="·">
                  {inZone('localState')}
                </FlowZone>
                <FlowZone title="🏠 Zustand / Redux" hint="shared client state" direction="col" minH="min-h-[56px]" empty="·">
                  {inZone('globalState')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
