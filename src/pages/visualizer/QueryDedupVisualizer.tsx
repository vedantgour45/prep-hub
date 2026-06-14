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
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';

type Loc = 'compA' | 'compB' | 'cache' | 'flight' | 'server';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'componentA' | 'componentB' | 'queryClient' | 'server' | null;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [],
    caption: 'Two components will request the same data. Watch how many requests actually leave.',
    actor: null,
    activeId: null,
  });

  push({
    items: [it('oa', "useQuery(['user', 1])", 'compA', 'primary')],
    actor: 'componentA',
    activeId: 'oa',
    caption: 'ComponentA mounts and subscribes to the key ["user", 1].',
  });
  push({
    items: [
      it('oa', "observer A → ['user',1]", 'compA', 'primary'),
      it('e1', "cache entry ['user',1] · pending", 'cache', 'warning'),
      it('r1', 'GET /user/1', 'flight', 'warning'),
    ],
    actor: 'queryClient',
    activeId: 'r1',
    caption:
      '→ No cache entry existed, so the QueryClient creates one and sends ONE request to the server.',
  });
  push({
    items: [
      it('oa', "observer A → ['user',1]", 'compA', 'primary'),
      it('ob', "useQuery(['user', 1])", 'compB', 'success'),
      it('e1', "cache entry ['user',1] · pending", 'cache', 'warning'),
      it('r1', 'GET /user/1', 'flight', 'warning'),
    ],
    actor: 'componentB',
    activeId: 'ob',
    caption:
      'ComponentB mounts with the SAME key while the request is still in flight…',
  });
  push({
    items: [
      it('oa', "observer A → ['user',1]", 'compA', 'primary'),
      it('ob', "observer B → ['user',1]", 'compB', 'success'),
      it('e1', "cache entry ['user',1] · pending · 2 observers", 'cache', 'warning'),
      it('r1', 'GET /user/1', 'flight', 'warning'),
    ],
    actor: 'queryClient',
    activeId: 'e1',
    caption:
      '→ DEDUPLICATED: B\'s observer attaches to the EXISTING pending entry. No second request leaves - the cache entry pulses with 2 observers.',
  });
  push({
    items: [
      it('oa', "observer A → ['user',1]", 'compA', 'primary'),
      it('ob', "observer B → ['user',1]", 'compB', 'success'),
      it('e1', "['user',1] · { name: 'Sam' }", 'cache', 'success'),
      it('r1', '200 { name: "Sam" }', 'server', 'success'),
    ],
    actor: 'server',
    activeId: 'r1',
    caption: 'The single response lands and fills the cache entry.',
  });
  push({
    items: [
      it('oa', 'A renders Sam ✓', 'compA', 'success'),
      it('ob', 'B renders Sam ✓', 'compB', 'success'),
      it('e1', "['user',1] · fresh", 'cache', 'success'),
    ],
    actor: 'queryClient',
    caption:
      '→ The data fans out to BOTH observers simultaneously - one network call, two consumers. This is why you can call useQuery in every component that needs the data.',
  });
  push({
    items: [
      it('oa', 'A renders Sam ✓', 'compA', 'success'),
      it('ob2', "B now wants ['user', 2]", 'compB', 'danger'),
      it('e1', "['user',1] · fresh", 'cache', 'success'),
      it('e2', "cache entry ['user',2] · pending", 'cache', 'warning'),
      it('r2', 'GET /user/2', 'flight', 'danger'),
    ],
    actor: 'queryClient',
    activeId: 'r2',
    caption:
      'Contrast: a DIFFERENT key is a different entry - its own request flies. Deduplication is per-key, which is why stable, serializable query keys matter.',
  });

  return frames;
}

export function QueryDedupVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  const inZone = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="Request deduplication"
      subtitle="Two components, one query key, one network request - the cache is the meeting point."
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
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="React Query keys every cache entry by its queryKey. When a second useQuery with the same key mounts while a fetch is in flight, its observer attaches to the existing entry instead of firing a duplicate request; when the response arrives it fans out to all observers at once. This makes co-locating data needs safe - each component declares useQuery for what it needs and the library collapses the network traffic. Keys must be stable and serializable, since they're also the handle for invalidation." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Query client">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Component A" active={frame.actor === 'componentA'} />
                <Actor label="Component B" active={frame.actor === 'componentB'} />
                <Actor label="QueryClient" active={frame.actor === 'queryClient'} />
                <Actor label="Server" active={frame.actor === 'server'} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FlowZone title="Component A" direction="col" empty="unmounted">
                  {inZone('compA')}
                </FlowZone>
                <FlowZone title="Component B" direction="col" empty="unmounted">
                  {inZone('compB')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="Query cache"
                  hint="one entry per key"
                  direction="col"
                  highlight={frame.items.some((i) => i.loc === 'cache' && i.id === frame.activeId)}
                  empty="empty"
                >
                  {inZone('cache')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <FlowZone title="In flight" direction="col" empty="no requests">
                  {inZone('flight')}
                </FlowZone>
                <FlowZone title="Server" direction="col" empty="idle">
                  {inZone('server')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
