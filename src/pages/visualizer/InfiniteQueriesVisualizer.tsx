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

type Loc = 'feed' | 'pages' | 'flight' | 'server';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'observer' | 'queryClient' | 'server' | null;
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
    caption: 'useInfiniteQuery feeds an endless list. Pages accumulate; a cursor links them.',
    actor: null,
    activeId: null,
  });

  push({
    items: [it('r1', 'GET /posts?cursor=null', 'flight', 'primary')],
    actor: 'queryClient',
    activeId: 'r1',
    caption: 'Initial fetch - no cursor yet.',
  });
  push({
    items: [
      it('p1', 'page 1 · posts 1–10 · nextCursor: 10', 'pages', 'success'),
      it('f1', 'posts 1–10', 'feed', 'success'),
    ],
    actor: 'server',
    activeId: 'p1',
    caption:
      'Page 1 lands in data.pages[0] and renders. Its nextCursor (10) is the key to the next page.',
  });
  push({
    items: [
      it('p1', 'page 1 · posts 1–10 · nextCursor: 10', 'pages', 'success'),
      it('f1', 'posts 1–10', 'feed', 'success'),
    ],
    actor: 'observer',
    caption:
      'The user scrolls; the sentinel enters the viewport → IntersectionObserver fires fetchNextPage().',
  });
  push({
    items: [
      it('p1', 'page 1 · posts 1–10 · nextCursor: 10', 'pages', 'success'),
      it('f1', 'posts 1–10', 'feed', 'success'),
      it('r2', 'GET /posts?cursor=10', 'flight', 'primary'),
    ],
    actor: 'queryClient',
    activeId: 'r2',
    caption:
      '→ getNextPageParam read the last page\'s cursor - watch it travel to the server as the request param.',
  });
  push({
    items: [
      it('p1', 'page 1 · posts 1–10 · nextCursor: 10', 'pages', 'success'),
      it('p2', 'page 2 · posts 11–20 · nextCursor: 20', 'pages', 'success'),
      it('f1', 'posts 1–10', 'feed', 'success'),
      it('f2', 'posts 11–20', 'feed', 'success'),
    ],
    actor: 'server',
    activeId: 'p2',
    caption: 'Page 2 APPENDS to data.pages - the feed grows, nothing re-fetches.',
  });
  push({
    items: [
      it('p1', 'page 1 · posts 1–10 · nextCursor: 10', 'pages', 'success'),
      it('p2', 'page 2 · posts 11–20 · nextCursor: 20', 'pages', 'success'),
      it('p3', 'page 3 · posts 21–30 · nextCursor: 30', 'pages', 'success'),
      it('f1', 'posts 1–10', 'feed', 'success'),
      it('f2', 'posts 11–20', 'feed', 'success'),
      it('f3', 'posts 21–30', 'feed', 'success'),
    ],
    actor: 'server',
    activeId: 'p3',
    caption: 'Another scroll, another page. data.pages is now an array of three.',
  });
  push({
    items: [
      it('p1', 'page 1 · refetching…', 'pages', 'warning'),
      it('p2', 'page 2 · queued', 'pages', 'warning'),
      it('p3', 'page 3 · queued', 'pages', 'warning'),
      it('f1', 'posts 1–10', 'feed', 'success'),
      it('f2', 'posts 11–20', 'feed', 'success'),
      it('f3', 'posts 21–30', 'feed', 'success'),
      it('r4', 'refetch page 1, then 2, then 3', 'flight', 'warning'),
    ],
    actor: 'queryClient',
    activeId: 'r4',
    caption:
      'A refetch (focus/invalidation) re-runs ALL pages IN SEQUENCE - each needs the previous cursor. Long feeds make refetches expensive; that\'s the trade-off.',
  });
  push({
    items: [
      it('p2', 'page 2 · posts 11–20', 'pages', 'success'),
      it('p3', 'page 3 · posts 21–30', 'pages', 'success'),
      it('f2', 'posts 11–20', 'feed', 'success'),
      it('f3', 'posts 21–30', 'feed', 'success'),
    ],
    actor: 'queryClient',
    activeId: 'p3',
    caption:
      'maxPages: 2 → the OLDEST page is dropped from memory as new ones arrive. Bounded memory for endless feeds.',
  });

  return frames;
}

export function InfiniteQueriesVisualizer() {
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
      title="Infinite queries"
      subtitle="Pages accumulate in data.pages; the cursor from each page unlocks the next."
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
          <Panel title="Hook shape">
            <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.65] text-[hsl(var(--foreground))]">
              <code>{`useInfiniteQuery({\n  queryKey: ['posts'],\n  queryFn: ({ pageParam }) =>\n    fetchPosts(pageParam),\n  initialPageParam: null,\n  getNextPageParam: (last) =>\n    last.nextCursor,\n  maxPages: 2,\n});`}</code>
            </pre>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="useInfiniteQuery stores results as an array of pages plus their pageParams. getNextPageParam derives the cursor for the next request from the last page, and fetchNextPage (typically triggered by an IntersectionObserver sentinel) appends a page. Refetches re-run every page sequentially since each depends on the previous cursor, which is why long feeds cap history with maxPages. Cursor-based pagination beats offset-based for feeds because inserts don't shift the window." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Infinite feed">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="IntersectionObserver" active={frame.actor === 'observer'} />
                <Actor label="QueryClient" active={frame.actor === 'queryClient'} />
                <Actor label="Server" active={frame.actor === 'server'} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="Feed UI" hint="sentinel at the bottom" direction="col" minH="min-h-[180px]" empty="empty feed">
                  {inZone('feed')}
                </FlowZone>
                <FlowZone title="data.pages" hint="cache structure" direction="col" minH="min-h-[180px]" empty="no pages">
                  {inZone('pages')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <FlowZone title="In flight" direction="col" empty="idle">
                  {inZone('flight')}
                </FlowZone>
                <FlowZone title="Server" hint="cursor-paginated API" direction="col" empty="idle">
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
