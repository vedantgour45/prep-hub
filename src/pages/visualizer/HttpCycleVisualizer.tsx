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
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

type Stage = 'dns' | 'tcp' | 'tls' | 'request' | 'server' | 'response' | 'close';
interface Frame {
  active: Stage | null;
  /** Estimated cumulative latency for the demo. */
  ms: number;
  caption: string;
}

const STAGES: { id: Stage; label: string; ms: number; description: string }[] = [
  { id: 'dns', label: 'DNS lookup', ms: 30, description: 'Resolve hostname → IP via the system / OS resolver.' },
  { id: 'tcp', label: 'TCP handshake', ms: 60, description: 'Three-way SYN / SYN-ACK / ACK to open a socket.' },
  { id: 'tls', label: 'TLS handshake', ms: 80, description: 'Negotiate cipher, exchange keys. TLS 1.3 is 1-RTT.' },
  { id: 'request', label: 'Send request', ms: 20, description: 'Browser writes request headers + body to the socket.' },
  { id: 'server', label: 'Server processes', ms: 120, description: 'TTFB - time until the first response byte. Dominated by DB + app code.' },
  { id: 'response', label: 'Receive response', ms: 50, description: 'Server streams response headers + body back.' },
  { id: 'close', label: 'Reuse / close', ms: 0, description: 'HTTP/2 keeps the connection open for the next request.' },
];

function buildTimeline(): Frame[] {
  const frames: Frame[] = [{ active: null, ms: 0, caption: 'Browser is about to request https://api.example.com/user.' }];
  let cumul = 0;
  for (const s of STAGES) {
    cumul += s.ms;
    frames.push({ active: s.id, ms: cumul, caption: `${s.label}: ${s.description}` });
  }
  frames.push({
    active: null,
    ms: cumul,
    caption: `Total round trip: ~${cumul}ms. Subsequent requests on the same connection skip DNS / TCP / TLS.`,
  });
  return frames;
}

export function HttpCycleVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="HTTP request lifecycle"
      subtitle="Every request walks through these stages. Latency budgets help you find where to optimize."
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
        <div className="lg:col-span-8">
          <Panel title="Waterfall">
            <div className="p-4 space-y-2">
              {STAGES.map((s) => {
                const isActive = frame.active === s.id;
                const isDone =
                  STAGES.findIndex((x) => x.id === frame.active) >
                  STAGES.findIndex((x) => x.id === s.id);
                return (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className="w-32 shrink-0">
                      <p className={cn('text-[13px] font-medium', isActive && 'text-[hsl(var(--primary))]')}>
                        {s.label}
                      </p>
                    </div>
                    <div className="flex-1 h-7 bg-[hsl(var(--surface-muted))] rounded-md overflow-hidden relative">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: isActive || isDone ? `${(s.ms / 200) * 100}%` : '0%',
                        }}
                        transition={{ duration: 0.3 }}
                        className={cn(
                          'absolute inset-y-0 left-0 rounded-md',
                          isActive ? 'bg-[hsl(var(--primary))]' : 'bg-emerald-500/70',
                        )}
                      />
                      <span className="absolute inset-0 grid place-items-center text-[11px] font-mono text-[hsl(var(--muted-foreground))]">
                        {s.ms}ms
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-4 py-3 border-t border-[hsl(var(--border-soft))] flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Cumulative</span>
              <motion.span
                key={frame.ms}
                initial={{ scale: 1.15, opacity: 0.5 }}
                animate={{ scale: 1, opacity: 1 }}
                className="font-mono text-sm text-[hsl(var(--foreground))]"
              >
                {frame.ms}ms
              </motion.span>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS['http-req-res'] ?? ''} />
        </div>
      </div>
    </VisualizerShell>
  );
}
