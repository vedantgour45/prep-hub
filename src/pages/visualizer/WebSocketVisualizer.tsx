import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
} from './_shared';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type Status = 'idle' | 'connecting' | 'open' | 'closed';
type Direction = 'client→server' | 'server→client';
interface Message {
  id: number;
  direction: Direction;
  payload: string;
}
interface Frame {
  status: Status;
  messages: Message[];
  active: 'client' | 'server' | null;
  caption: string;
}

function buildTimeline(): Frame[] {
  const m = (id: number, direction: Direction, payload: string): Message => ({ id, direction, payload });
  return [
    { status: 'idle', messages: [], active: null, caption: 'No connection. The page is idle.' },
    {
      status: 'connecting',
      messages: [],
      active: 'client',
      caption: 'Client opens new WebSocket("wss://chat.example.com/"). HTTP Upgrade handshake begins.',
    },
    {
      status: 'open',
      messages: [],
      active: 'server',
      caption: 'Server responds 101 Switching Protocols. The TCP connection is upgraded to a duplex WebSocket.',
    },
    {
      status: 'open',
      messages: [m(1, 'client→server', '{ "type":"join","room":"general" }')],
      active: 'client',
      caption: 'Client sends a JSON frame. No HTTP overhead - just framed bytes over the open socket.',
    },
    {
      status: 'open',
      messages: [
        m(1, 'client→server', '{ "type":"join","room":"general" }'),
        m(2, 'server→client', '{ "type":"joined","room":"general","members":42 }'),
      ],
      active: 'server',
      caption: 'Server pushes acknowledgement. No client request needed.',
    },
    {
      status: 'open',
      messages: [
        m(1, 'client→server', '{ "type":"join","room":"general" }'),
        m(2, 'server→client', '{ "type":"joined","room":"general","members":42 }'),
        m(3, 'server→client', '{ "type":"msg","from":"Ada","text":"hi!" }'),
      ],
      active: 'server',
      caption: 'Another push from the server - a chat message from someone else. Server can speak any time.',
    },
    {
      status: 'open',
      messages: [
        m(1, 'client→server', '{ "type":"join","room":"general" }'),
        m(2, 'server→client', '{ "type":"joined","room":"general","members":42 }'),
        m(3, 'server→client', '{ "type":"msg","from":"Ada","text":"hi!" }'),
        m(4, 'client→server', '{ "type":"msg","text":"hello, everyone" }'),
      ],
      active: 'client',
      caption: 'Client sends its own message. Both directions are independent - full duplex.',
    },
    {
      status: 'closed',
      messages: [
        m(1, 'client→server', '{ "type":"join","room":"general" }'),
        m(2, 'server→client', '{ "type":"joined","room":"general","members":42 }'),
        m(3, 'server→client', '{ "type":"msg","from":"Ada","text":"hi!" }'),
        m(4, 'client→server', '{ "type":"msg","text":"hello, everyone" }'),
      ],
      active: null,
      caption: 'Either side can send a close frame. Socket tears down. Reconnect logic kicks in client-side.',
    },
  ];
}

export function WebSocketVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="WebSockets"
      subtitle="A long-lived, full-duplex connection. Either side can send a frame at any moment."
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
        <div className="lg:col-span-7">
          <Panel title={`Connection status: ${frame.status}`}>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 items-stretch">
                <Endpoint label="Client" active={frame.active === 'client'} />
                <Endpoint label="Server" active={frame.active === 'server'} />
              </div>
              <div className="h-2 rounded-full bg-[hsl(var(--surface-muted))] overflow-hidden">
                <motion.div
                  animate={{
                    width:
                      frame.status === 'open' || frame.status === 'closed' ? '100%' : '40%',
                    backgroundColor:
                      frame.status === 'open'
                        ? 'hsl(248 70% 64%)'
                        : frame.status === 'closed'
                        ? 'hsl(4 72% 55%)'
                        : 'hsl(40 80% 50%)',
                  }}
                  transition={{ duration: 0.3 }}
                  className="h-full"
                />
              </div>
            </div>
          </Panel>

          <div className="mt-4">
            <Panel title="Message log">
              <div className="p-4 space-y-2 min-h-[200px]">
                <AnimatePresence initial={false}>
                  {frame.messages.map((m) => (
                    <motion.div
                      key={m.id}
                      layout
                      initial={{ opacity: 0, x: m.direction === 'client→server' ? -10 : 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25 }}
                      className={cn(
                        'rounded-md border px-3 py-2 font-mono text-[12.5px]',
                        m.direction === 'client→server'
                          ? 'bg-[hsl(var(--primary-soft))] border-[hsl(var(--primary))]/30 mr-12'
                          : 'bg-emerald-500/10 border-emerald-500/30 ml-12',
                      )}
                    >
                      <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                        {m.direction}
                      </p>
                      <p className="mt-0.5">{m.payload}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {frame.messages.length === 0 && (
                  <p className="text-xs text-[hsl(var(--subtle-foreground))]">
                    No frames yet.
                  </p>
                )}
              </div>
            </Panel>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS.websockets} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Endpoint({ label, active }: { label: string; active: boolean }) {
  return (
    <motion.div
      animate={{ scale: active ? 1.04 : 1 }}
      className={cn(
        'p-4 rounded-md border text-center',
        active
          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
          : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
      )}
    >
      <p className={cn('text-[14px] font-medium', active && 'text-[hsl(var(--primary))]')}>
        {label}
      </p>
      <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
        {active ? 'sending' : 'idle'}
      </p>
    </motion.div>
  );
}
