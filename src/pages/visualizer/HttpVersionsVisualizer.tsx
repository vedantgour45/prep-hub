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

type Loc = 'queue' | 'conn1' | 'conn2' | 'done';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'browser' | 'server' | null;
  activeId: string | null;
}

type Version = 'h1' | 'h2' | 'h3';

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(version: Version): Frame[] {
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

  if (version === 'h1') {
    frames.push({
      items: [
        it('a', 'index.html', 'queue', 'primary'),
        it('b', 'styles.css (SLOW)', 'queue', 'warning'),
        it('c', 'app.js', 'queue', 'primary'),
        it('d', 'hero.jpg', 'queue', 'primary'),
        it('e', 'icon-1.png', 'queue', 'primary'),
        it('f', 'icon-2.png', 'queue', 'primary'),
      ],
      caption:
        'Six assets, HTTP/1.1: one request AT A TIME per connection. Browsers open ~6 parallel connections per origin as a workaround - here we show 2.',
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('a', 'index.html ▶', 'conn1', 'primary'),
        it('b', 'styles.css (SLOW) ▶', 'conn2', 'warning'),
        it('c', 'app.js', 'queue', 'primary'),
        it('d', 'hero.jpg', 'queue', 'primary'),
        it('e', 'icon-1.png', 'queue', 'primary'),
        it('f', 'icon-2.png', 'queue', 'primary'),
      ],
      actor: 'browser',
      caption: 'Two connections, two requests in flight. The other four WAIT in the queue.',
    });
    push({
      items: [
        it('a', 'index.html ✓', 'done', 'success'),
        it('b', 'styles.css (SLOW) ▶ still going…', 'conn2', 'warning'),
        it('c', 'app.js ▶', 'conn1', 'primary'),
        it('d', 'hero.jpg', 'queue', 'primary'),
        it('e', 'icon-1.png', 'queue', 'primary'),
        it('f', 'icon-2.png', 'queue', 'primary'),
      ],
      actor: 'server',
      activeId: 'b',
      caption:
        '→ HEAD-OF-LINE BLOCKING: the slow CSS hogs connection 2. Everything queued behind it just waits - the connection can\'t interleave.',
    });
    push({
      items: [
        it('a', 'index.html ✓', 'done', 'success'),
        it('c', 'app.js ✓', 'done', 'success'),
        it('b', 'styles.css STILL blocking conn 2…', 'conn2', 'danger'),
        it('d', 'hero.jpg ▶', 'conn1', 'primary'),
        it('e', 'icon-1.png', 'queue', 'primary'),
        it('f', 'icon-2.png', 'queue', 'primary'),
      ],
      actor: 'server',
      activeId: 'b',
      caption: 'Connection 1 churns through the queue alone while the slow response blocks half our capacity.',
    });
    push({
      items: [
        it('a', 'index.html ✓', 'done', 'success'),
        it('c', 'app.js ✓', 'done', 'success'),
        it('b', 'styles.css ✓ (finally)', 'done', 'success'),
        it('d', 'hero.jpg ✓', 'done', 'success'),
        it('e', 'icon-1.png ✓', 'done', 'success'),
        it('f', 'icon-2.png ✓', 'done', 'success'),
      ],
      actor: null,
      caption:
        'All done - eventually. H1-era workarounds existed for this: domain sharding, sprite sheets, bundling everything into one file.',
    });
  } else if (version === 'h2') {
    frames.push({
      items: [
        it('a', 'index.html', 'queue', 'primary'),
        it('b', 'styles.css (SLOW)', 'queue', 'warning'),
        it('c', 'app.js', 'queue', 'primary'),
        it('d', 'hero.jpg', 'queue', 'primary'),
        it('e', 'icon-1.png', 'queue', 'primary'),
        it('f', 'icon-2.png', 'queue', 'primary'),
      ],
      caption: 'Same six assets, HTTP/2: ONE connection, but responses are split into interleaved FRAMES.',
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('a', 'html ▦▦', 'conn1', 'primary'),
        it('b', 'css ▦', 'conn1', 'warning'),
        it('c', 'js ▦▦', 'conn1', 'primary'),
        it('d', 'jpg ▦', 'conn1', 'primary'),
        it('e', 'png ▦▦', 'conn1', 'primary'),
        it('f', 'png ▦', 'conn1', 'primary'),
      ],
      actor: 'browser',
      caption:
        '→ MULTIPLEXING: all six streams travel the SAME connection simultaneously, chopped into frames that interleave. No queue.',
    });
    push({
      items: [
        it('a', 'index.html ✓', 'done', 'success'),
        it('c', 'app.js ✓', 'done', 'success'),
        it('d', 'hero.jpg ✓', 'done', 'success'),
        it('b', 'css ▦ (slow, but blocking NOBODY)', 'conn1', 'warning'),
        it('e', 'icon-1.png ✓', 'done', 'success'),
        it('f', 'icon-2.png ✓', 'done', 'success'),
      ],
      actor: 'server',
      activeId: 'b',
      caption:
        '→ The slow CSS is still slow - but its frames interleave with everyone else\'s, so nothing waits behind it. Application-level head-of-line blocking: solved.',
    });
    push({
      items: [
        it('a', '✓', 'done', 'success'),
        it('b', 'css ✗ stalled', 'conn1', 'danger'),
        it('c', '✓', 'done', 'success'),
        it('d', 'jpg ✗ stalled', 'conn1', 'danger'),
        it('e', '✗ stalled', 'conn1', 'danger'),
        it('f', '✗ stalled', 'conn1', 'danger'),
      ],
      actor: 'server',
      caption:
        'BUT: lose one TCP packet and TCP\'s ordering guarantee stalls EVERY stream on the connection until retransmission - head-of-line blocking moved down to the transport layer.',
    });
  } else {
    frames.push({
      items: [
        it('b', 'css stream', 'conn1', 'warning'),
        it('d', 'jpg stream', 'conn1', 'primary'),
        it('e', 'png stream', 'conn1', 'primary'),
      ],
      caption:
        'HTTP/3 runs on QUIC (UDP). Streams are independent at the TRANSPORT level. Same packet-loss scenario…',
      actor: null,
      activeId: null,
    });
    push({
      items: [
        it('b', 'css stream ✗ lost packet - only THIS stream waits', 'conn1', 'danger'),
        it('d', 'jpg stream ▦ flowing', 'conn1', 'success'),
        it('e', 'png stream ▦ flowing', 'conn1', 'success'),
      ],
      actor: 'server',
      activeId: 'b',
      caption:
        '→ A lost packet pauses ONLY the stream it belonged to. The others keep flowing. QUIC also folds the TLS handshake into connection setup (faster) and survives network switches (connection migration).',
    });
    push({
      caption:
        'Summary: H1 = one response per connection (browsers fake parallelism with ~6 sockets). H2 = one connection, multiplexed frames, but TCP loss stalls all. H3/QUIC = independent streams over UDP, loss isolates per stream.',
    });
  }

  return frames;
}

const VERSIONS: { id: Version; label: string }[] = [
  { id: 'h1', label: 'HTTP/1.1' },
  { id: 'h2', label: 'HTTP/2' },
  { id: 'h3', label: 'HTTP/3 (QUIC)' },
];

export function HttpVersionsVisualizer() {
  const [version, setVersion] = useState<Version>('h1');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(version);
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

  return (
    <VisualizerShell
      title="HTTP/1.1 vs HTTP/2 vs HTTP/3"
      subtitle="Six assets, one slow response - watch where the head-of-line blocking lives in each version."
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
        {VERSIONS.map((v) => (
          <button
            key={v.id}
            onClick={() => {
              setVersion(v.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 font-mono text-[12px] transition-colors focus-ring',
              version === v.id
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="HTTP/1.1 serves one response per connection, so browsers open ~6 parallel sockets and slow responses block everything queued behind them. HTTP/2 multiplexes many streams as interleaved frames over one connection (plus header compression), eliminating application-level head-of-line blocking - but a lost TCP packet still stalls every stream. HTTP/3 moves to QUIC over UDP: streams are independent at the transport level so loss only pauses its own stream, and the TLS handshake merges into connection setup. Old H1 hacks (sharding, spriting, mega-bundles) are anti-patterns on H2+." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Connections">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Browser" active={frame.actor === 'browser'} />
                <Actor label="Server" active={frame.actor === 'server'} />
              </div>
              <div className="flex flex-col gap-3">
                {version === 'h1' && (
                  <FlowZone title="Waiting queue" hint="head-of-line" direction="row" minH="min-h-[52px]" empty="empty">
                    {inZone('queue')}
                  </FlowZone>
                )}
                <FlowZone
                  title={version === 'h1' ? 'Connection 1' : version === 'h2' ? 'ONE connection - interleaved frames' : 'QUIC connection - independent streams'}
                  direction="row"
                  minH="min-h-[56px]"
                  highlight={frame.items.some((i) => i.loc === 'conn1' && i.id === frame.activeId)}
                  empty="idle"
                >
                  {inZone('conn1')}
                </FlowZone>
                {version === 'h1' && (
                  <FlowZone title="Connection 2" direction="row" minH="min-h-[56px]" empty="idle">
                    {inZone('conn2')}
                  </FlowZone>
                )}
                <FlowZone title="Delivered" direction="row" minH="min-h-[52px]" empty="nothing yet">
                  {inZone('done')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
