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

type Loc = 'viewport' | 'recycled' | 'flight' | 'server';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  domNodes: number;
  caption: string;
  actor: 'scroll' | 'observer' | 'server' | 'user' | null;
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
      domNodes: f.domNodes ?? prev.domNodes,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
    });
  };

  frames.push({
    items: [
      it('p1', 'post 1', 'viewport', 'primary'),
      it('p2', 'post 2', 'viewport', 'primary'),
      it('p3', 'post 3', 'viewport', 'primary'),
      it('sen', '▼ sentinel', 'viewport', 'neutral'),
    ],
    domNodes: 4,
    caption:
      'An infinite feed = three mechanisms working together: an observer trigger, windowing, and optimistic interactions. Page 1 is rendered; an invisible sentinel sits at the bottom.',
    actor: null,
    activeId: null,
  });

  push({
    items: [
      it('p1', 'post 1', 'viewport', 'primary'),
      it('p2', 'post 2', 'viewport', 'primary'),
      it('p3', 'post 3', 'viewport', 'primary'),
      it('sen', '▼ sentinel ENTERS viewport', 'viewport', 'warning'),
    ],
    actor: 'scroll',
    activeId: 'sen',
    caption: 'The user scrolls down - the sentinel crosses into the viewport…',
  });
  push({
    items: [
      it('p1', 'post 1', 'viewport', 'primary'),
      it('p2', 'post 2', 'viewport', 'primary'),
      it('p3', 'post 3', 'viewport', 'primary'),
      it('sen', '▼ sentinel', 'viewport', 'neutral'),
      it('req', 'GET /feed?cursor=3', 'flight', 'warning'),
    ],
    actor: 'observer',
    activeId: 'req',
    caption:
      '→ IntersectionObserver fires (no scroll-event polling, no layout thrash) → fetchNextPage with the cursor travels to the server.',
  });
  push({
    items: [
      it('p1', 'post 1 → placeholder', 'recycled', 'neutral'),
      it('p2', 'post 2 → placeholder', 'recycled', 'neutral'),
      it('p3', 'post 3', 'viewport', 'primary'),
      it('p4', 'post 4 (new)', 'viewport', 'success'),
      it('p5', 'post 5 (new)', 'viewport', 'success'),
      it('sen', '▼ sentinel', 'viewport', 'neutral'),
    ],
    domNodes: 4,
    actor: 'server',
    activeId: 'p4',
    caption:
      '→ Page 2 appends - AND the posts that scrolled out are RECYCLED into cheap placeholders (windowing). Watch the DOM counter: it stays flat as the feed grows.',
  });
  push({
    items: [
      it('p3', 'post 3', 'viewport', 'primary'),
      it('p4', 'post 4 ❤️ (optimistic)', 'viewport', 'warning'),
      it('p5', 'post 5', 'viewport', 'success'),
      it('like', 'POST /like', 'flight', 'warning'),
      it('p1', 'placeholder', 'recycled', 'neutral'),
      it('p2', 'placeholder', 'recycled', 'neutral'),
      it('sen', '▼ sentinel', 'viewport', 'neutral'),
    ],
    actor: 'user',
    activeId: 'p4',
    caption:
      'The user likes post 4 → the heart fills INSTANTLY (optimistic) while the mutation travels in the background.',
  });
  push({
    items: [
      it('p3', 'post 3', 'viewport', 'primary'),
      it('p4', 'post 4 ❤️ confirmed', 'viewport', 'success'),
      it('p5', 'post 5', 'viewport', 'success'),
      it('p1', 'placeholder', 'recycled', 'neutral'),
      it('p2', 'placeholder', 'recycled', 'neutral'),
      it('sen', '▼ sentinel', 'viewport', 'neutral'),
    ],
    actor: 'server',
    activeId: 'p4',
    caption: 'Server confirms - the optimistic state becomes real. (On error: rollback + toast.)',
  });
  push({
    caption:
      'The three pillars, named for the interviewer: (1) IntersectionObserver sentinel for pagination triggers, (2) windowing/recycling for constant DOM size, (3) optimistic mutations for instant interactions. Add scroll restoration and cursor-based pagination for senior bonus points.',
  });

  return frames;
}

export function InfiniteFeedVisualizer() {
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
      title="Design an infinite feed"
      subtitle="Observer trigger + windowing + optimistic likes - the three pillars in one timeline."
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
          <InterviewAnswer text="Structure the design around three mechanisms: an IntersectionObserver sentinel triggers cursor-based pagination as it enters the viewport (no scroll handlers, no forced layout); windowing recycles off-screen posts into placeholders so DOM size stays constant no matter how far the user scrolls; and interactions like likes apply optimistically with rollback on failure. Round out with scroll restoration on back-navigation, cursor (not offset) pagination so inserts don't shift pages, and skeleton loading states." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Feed anatomy">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Scroll" active={frame.actor === 'scroll'} />
                <Actor label="IntersectionObserver" active={frame.actor === 'observer'} />
                <Actor label="User" active={frame.actor === 'user'} />
                <Actor label="Server" active={frame.actor === 'server'} />
                <span className="ml-auto rounded-md border border-[hsl(var(--border))] px-2 py-0.5 font-mono text-[11px]">
                  DOM nodes: <span className="text-[hsl(var(--success))]">{frame.domNodes}</span>
                </span>
              </div>
              <div className="flex flex-col gap-3">
                <FlowZone title="Viewport (rendered posts)" direction="col" minH="min-h-[150px]" empty="-">
                  {inZone('viewport')}
                </FlowZone>
                <FlowZone title="Recycled (placeholders)" hint="windowing keeps DOM flat" direction="row" minH="min-h-[48px]" empty="·">
                  {inZone('recycled')}
                </FlowZone>
                <div className="grid grid-cols-2 gap-3">
                  <FlowZone title="In flight" direction="col" minH="min-h-[48px]" empty="·">
                    {inZone('flight')}
                  </FlowZone>
                  <FlowZone title="Server" direction="col" minH="min-h-[48px]" empty="idle">
                    {inZone('server')}
                  </FlowZone>
                </div>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
