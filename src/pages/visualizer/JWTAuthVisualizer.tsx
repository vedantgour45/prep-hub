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

type Actor = 'client' | 'server';
interface Frame {
  active: Actor | null;
  header: string;
  payload: string;
  signature: string;
  caption: string;
  /** Highlight a part of the token in the visual breakdown. */
  highlight?: 'header' | 'payload' | 'signature' | null;
}

const HEADER = '{"alg":"HS256","typ":"JWT"}';
const PAYLOAD_BASE = '{"sub":"u-42","name":"Ada","iat":1700000000,"exp":1700003600}';
const SIG = '〈HMAC_SHA256(header.payload, secret)〉';

function buildTimeline(): Frame[] {
  return [
    {
      active: null,
      header: '',
      payload: '',
      signature: '',
      caption: 'User signs in with email + password.',
    },
    {
      active: 'server',
      header: HEADER,
      payload: '',
      signature: '',
      highlight: 'header',
      caption: 'Server builds the header - algorithm and token type.',
    },
    {
      active: 'server',
      header: HEADER,
      payload: PAYLOAD_BASE,
      signature: '',
      highlight: 'payload',
      caption: 'Payload (claims): user id, name, issued-at, expires-at. Visible to anyone - DO NOT put secrets here.',
    },
    {
      active: 'server',
      header: HEADER,
      payload: PAYLOAD_BASE,
      signature: SIG,
      highlight: 'signature',
      caption: 'Server signs base64(header) + "." + base64(payload) with its secret. That signature is the trust anchor.',
    },
    {
      active: 'client',
      header: HEADER,
      payload: PAYLOAD_BASE,
      signature: SIG,
      caption: 'Token returned to client. Stored in an HttpOnly cookie (or, less safely, localStorage).',
    },
    {
      active: 'client',
      header: HEADER,
      payload: PAYLOAD_BASE,
      signature: SIG,
      caption: 'On every subsequent request, the client sends the token in Authorization: Bearer <token>.',
    },
    {
      active: 'server',
      header: HEADER,
      payload: PAYLOAD_BASE,
      signature: SIG,
      highlight: 'signature',
      caption: 'Server re-computes the signature using its secret and compares. Match = trust the payload.',
    },
    {
      active: 'server',
      header: HEADER,
      payload: PAYLOAD_BASE,
      signature: SIG,
      highlight: 'payload',
      caption: 'Check exp claim. If now > exp, reject as expired. Otherwise - request is authenticated as u-42.',
    },
  ];
}

export function JWTAuthVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="JWT authentication"
      subtitle="A signed token carries claims about the user. Server trusts it by verifying the signature."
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
          <Panel title="Flow">
            <div className="p-4 grid grid-cols-2 gap-3">
              <Actor label="Client" active={frame.active === 'client'} />
              <Actor label="Server" active={frame.active === 'server'} />
            </div>
          </Panel>

          <div className="mt-4">
            <Panel title="Token (header . payload . signature)">
              <div className="p-4 font-mono text-[12.5px] space-y-2">
                <TokenPart
                  label="header"
                  text={frame.header || '<empty>'}
                  highlight={frame.highlight === 'header'}
                  tone="rose"
                />
                <TokenPart
                  label="payload"
                  text={frame.payload || '<empty>'}
                  highlight={frame.highlight === 'payload'}
                  tone="violet"
                />
                <TokenPart
                  label="signature"
                  text={frame.signature || '<empty>'}
                  highlight={frame.highlight === 'signature'}
                  tone="cyan"
                />
              </div>
            </Panel>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <Panel title="Common mistakes">
            <ul className="p-4 text-[13px] space-y-1.5 text-[hsl(var(--muted-foreground))]">
              <li>• Storing JWT in localStorage → readable by any XSS.</li>
              <li>• Long-lived access tokens with no revocation path.</li>
              <li>• Trusting the alg header → "alg: none" attack.</li>
              <li>• Putting secrets in the payload (it's base64, not encrypted).</li>
            </ul>
          </Panel>
          <InterviewAnswer text={VISUALIZER_ANSWERS['jwt-auth']} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Actor({ label, active }: { label: string; active: boolean }) {
  return (
    <motion.div
      animate={{ scale: active ? 1.03 : 1 }}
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
    </motion.div>
  );
}

function TokenPart({
  label,
  text,
  highlight,
  tone,
}: {
  label: string;
  text: string;
  highlight?: boolean;
  tone: 'rose' | 'violet' | 'cyan';
}) {
  const tones: Record<typeof tone, string> = {
    rose: 'bg-rose-500/10 border-rose-500/30',
    violet: 'bg-violet-500/10 border-violet-500/30',
    cyan: 'bg-cyan-500/10 border-cyan-500/30',
  };
  // Explicit resting border colors (the -500/30 values) - animating
  // borderColor to `undefined` would leave the highlight stuck after the
  // first animation instead of reverting.
  const restingBorder: Record<typeof tone, string> = {
    rose: 'rgba(244, 63, 94, 0.3)',
    violet: 'rgba(139, 92, 246, 0.3)',
    cyan: 'rgba(6, 182, 212, 0.3)',
  };
  return (
    <motion.div
      animate={{
        scale: highlight ? 1.02 : 1,
        borderColor: highlight ? 'hsl(248 70% 64%)' : restingBorder[tone],
      }}
      className={cn('rounded-md border p-3', tones[tone])}
    >
      <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">
        {label}
      </p>
      <p className="break-all">{text}</p>
    </motion.div>
  );
}
