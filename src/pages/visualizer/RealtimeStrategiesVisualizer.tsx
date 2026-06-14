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

type Lane = 'short' | 'long' | 'sse' | 'ws';

interface Item {
  id: string;
  label: string;
  lane: Lane;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'client' | 'server' | null;
  activeId: string | null;
  received: Record<Lane, boolean>;
}

const it = (id: string, label: string, lane: Lane, tone: FlowTone): Item => ({
  id,
  label,
  lane,
  tone,
});

const NONE: Record<Lane, boolean> = { short: false, long: false, sse: false, ws: false };

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  const push = (f: Partial<Frame>) => {
    const prev = frames.at(-1)!;
    frames.push({
      items: f.items ?? prev.items,
      caption: f.caption ?? '',
      actor: f.actor !== undefined ? f.actor : null,
      activeId: f.activeId !== undefined ? f.activeId : null,
      received: f.received ?? prev.received,
    });
  };

  frames.push({
    items: [],
    caption:
      'Four ways to get server events to the browser. Same scenario in every lane: a chat message will be born on the server mid-timeline.',
    actor: null,
    activeId: null,
    received: NONE,
  });

  push({
    items: [
      it('s1', 'poll → "anything new?" → empty 204', 'short', 'warning'),
      it('l1', 'request… HELD OPEN by server', 'long', 'primary'),
      it('e1', 'GET /events (connection stays open)', 'sse', 'primary'),
      it('w1', 'HTTP 101 Upgrade → socket open', 'ws', 'primary'),
    ],
    actor: 'client',
    caption:
      'Setup: short polling asks every 3s (mostly wasted round trips); long polling\'s request is parked at the server; SSE opens a one-way stream; WebSocket upgrades to a full-duplex socket.',
  });
  push({
    items: [
      it('s2', 'poll #2 → empty again', 'short', 'warning'),
      it('l1', 'still parked…', 'long', 'primary'),
      it('e1', 'stream idle', 'sse', 'primary'),
      it('w1', 'socket idle', 'ws', 'primary'),
    ],
    actor: 'client',
    caption:
      'Nothing has happened yet. Short polling keeps burning requests; the other three lanes just… wait. Zero overhead.',
  });
  push({
    items: [
      it('s2', 'poll #2 → empty', 'short', 'warning'),
      it('l1', 'parked…', 'long', 'primary'),
      it('e1', 'stream idle', 'sse', 'primary'),
      it('w1', 'socket idle', 'ws', 'primary'),
      it('msg', '💬 new message born on server!', 'ws', 'danger'),
    ],
    actor: 'server',
    activeId: 'msg',
    caption: '⚡ THE EVENT: a message arrives on the server. Who learns about it first?',
  });
  push({
    items: [
      it('s2', 'waiting for next poll (up to 3s!)…', 'short', 'danger'),
      it('l2', 'parked request RELEASED with the message', 'long', 'success'),
      it('e2', 'event: message → pushed down the stream', 'sse', 'success'),
      it('w2', 'frame: message → pushed instantly', 'ws', 'success'),
    ],
    actor: 'server',
    activeId: 'w2',
    received: { short: false, long: true, sse: true, ws: true },
    caption:
      '→ Long polling releases the held request, SSE and WebSocket push immediately - all three deliver in ~0ms. Short polling is still asleep until its next interval.',
  });
  push({
    items: [
      it('s3', 'poll #3 → finally gets the message', 'short', 'success'),
      it('l3', 'client immediately re-parks a new request', 'long', 'primary'),
      it('e2', 'stream stays open for the next event', 'sse', 'primary'),
      it('w3', 'client sends a reply UP the same socket ↑', 'ws', 'warning'),
    ],
    actor: 'client',
    activeId: 'w3',
    received: { short: true, long: true, sse: true, ws: true },
    caption:
      'Aftermath: short polling finally catches up (worst-case latency = the interval). Long polling must re-establish. SSE just keeps streaming (and auto-reconnects). Only WebSocket lets the CLIENT push back on the same connection.',
  });
  push({
    received: { short: true, long: true, sse: true, ws: true },
    caption:
      'Choosing: dashboards/feeds (server→client only) → SSE, it\'s plain HTTP and auto-reconnects. Chat/games/collab (bidirectional) → WebSocket. Long polling → legacy fallback. Short polling → only for infrequent, non-urgent updates.',
  });

  return frames;
}

const LANES: { id: Lane; title: string; hint: string }[] = [
  { id: 'short', title: 'Short polling', hint: 'request every 3s' },
  { id: 'long', title: 'Long polling', hint: 'server holds the request' },
  { id: 'sse', title: 'Server-Sent Events', hint: 'one-way HTTP stream' },
  { id: 'ws', title: 'WebSocket', hint: 'full-duplex socket' },
];

export function RealtimeStrategiesVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="Realtime strategies"
      subtitle="Short poll vs long poll vs SSE vs WebSocket - one event, four delivery speeds."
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
          <InterviewAnswer text="Short polling re-requests on an interval - simple but wasteful, with worst-case latency equal to the interval. Long polling parks the request until data exists, then the client immediately re-parks - near-realtime over plain HTTP but reconnect-heavy. SSE keeps one HTTP response open and streams server→client events with built-in auto-reconnect - ideal for feeds and notifications. WebSocket upgrades to a persistent full-duplex socket for true bidirectional traffic - chat, games, collaboration. Pick the simplest one that satisfies the direction and latency you need." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Four lanes, one event">
            <FlowBoard className="p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Client" active={frame.actor === 'client'} />
                <Actor label="Server" active={frame.actor === 'server'} />
              </div>
              <div className="flex flex-col gap-2.5">
                {LANES.map((lane) => (
                  <FlowZone
                    key={lane.id}
                    title={`${lane.title}${frame.received[lane.id] ? ' · 💬 delivered' : ''}`}
                    hint={lane.hint}
                    direction="row"
                    minH="min-h-[52px]"
                    highlight={frame.items.some((i) => i.lane === lane.id && i.id === frame.activeId)}
                    empty="·"
                  >
                    {frame.items
                      .filter((i) => i.lane === lane.id)
                      .map((i) => (
                        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
                          {i.label}
                        </FlowItem>
                      ))}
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
