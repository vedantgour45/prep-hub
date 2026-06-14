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

type Mode = 'simple' | 'preflight' | 'blocked';
interface Frame {
  mode: Mode;
  active: 'browser' | 'server' | null;
  request: { method: string; url: string; headers: string[] } | null;
  response: { status: number; headers: string[]; body: string } | null;
  delivered: boolean | null;
  caption: string;
}

function buildSimple(): Frame[] {
  return [
    {
      mode: 'simple',
      active: null,
      request: null,
      response: null,
      delivered: null,
      caption: 'Simple request: GET with safe headers. No preflight needed.',
    },
    {
      mode: 'simple',
      active: 'browser',
      request: {
        method: 'GET',
        url: 'https://api.example.com/posts',
        headers: ['Origin: https://app.example.com', 'Accept: application/json'],
      },
      response: null,
      delivered: null,
      caption: 'Browser fires the GET. Origin header tells the server who is calling.',
    },
    {
      mode: 'simple',
      active: 'server',
      request: {
        method: 'GET',
        url: 'https://api.example.com/posts',
        headers: ['Origin: https://app.example.com', 'Accept: application/json'],
      },
      response: {
        status: 200,
        headers: ['Access-Control-Allow-Origin: https://app.example.com', 'Content-Type: application/json'],
        body: '[{"id":1,"title":"Hello"}]',
      },
      delivered: null,
      caption: 'Server responds with the data AND an Allow-Origin header echoing the caller.',
    },
    {
      mode: 'simple',
      active: null,
      request: null,
      response: {
        status: 200,
        headers: ['Access-Control-Allow-Origin: https://app.example.com', 'Content-Type: application/json'],
        body: '[{"id":1,"title":"Hello"}]',
      },
      delivered: true,
      caption: 'Browser checks Allow-Origin against the page origin. Match → hand the body to JS.',
    },
  ];
}

function buildPreflight(): Frame[] {
  return [
    {
      mode: 'preflight',
      active: null,
      request: null,
      response: null,
      delivered: null,
      caption: 'Non-simple request: PUT with JSON body and Authorization. Preflight required.',
    },
    {
      mode: 'preflight',
      active: 'browser',
      request: {
        method: 'OPTIONS',
        url: 'https://api.example.com/posts/1',
        headers: [
          'Origin: https://app.example.com',
          'Access-Control-Request-Method: PUT',
          'Access-Control-Request-Headers: Content-Type, Authorization',
        ],
      },
      response: null,
      delivered: null,
      caption: 'Browser sends an OPTIONS preflight asking "are these allowed?"',
    },
    {
      mode: 'preflight',
      active: 'server',
      request: null,
      response: {
        status: 204,
        headers: [
          'Access-Control-Allow-Origin: https://app.example.com',
          'Access-Control-Allow-Methods: GET, PUT, DELETE',
          'Access-Control-Allow-Headers: Content-Type, Authorization',
          'Access-Control-Max-Age: 86400',
        ],
        body: '',
      },
      delivered: null,
      caption: 'Server says yes. Max-Age caches this approval for 24h - no preflight on repeat calls.',
    },
    {
      mode: 'preflight',
      active: 'browser',
      request: {
        method: 'PUT',
        url: 'https://api.example.com/posts/1',
        headers: [
          'Origin: https://app.example.com',
          'Content-Type: application/json',
          'Authorization: Bearer …',
        ],
      },
      response: null,
      delivered: null,
      caption: 'Now the real PUT goes out.',
    },
    {
      mode: 'preflight',
      active: 'server',
      request: null,
      response: {
        status: 200,
        headers: ['Access-Control-Allow-Origin: https://app.example.com', 'Content-Type: application/json'],
        body: '{"ok":true,"id":1}',
      },
      delivered: true,
      caption: 'Response with the matching Allow-Origin. Browser delivers to JS.',
    },
  ];
}

function buildBlocked(): Frame[] {
  return [
    {
      mode: 'blocked',
      active: 'browser',
      request: {
        method: 'GET',
        url: 'https://api.example.com/secret',
        headers: ['Origin: https://attacker.example'],
      },
      response: null,
      delivered: null,
      caption: 'Cross-origin GET from a different origin. Browser still sends it (CORS doesn\'t prevent sending).',
    },
    {
      mode: 'blocked',
      active: 'server',
      request: null,
      response: {
        status: 200,
        headers: ['Content-Type: application/json'],
        body: '{ secret: 42 }',
      },
      delivered: null,
      caption: 'Server responds with the body. But - no Access-Control-Allow-Origin header.',
    },
    {
      mode: 'blocked',
      active: null,
      request: null,
      response: {
        status: 200,
        headers: ['Content-Type: application/json'],
        body: '{ secret: 42 }',
      },
      delivered: false,
      caption: 'Browser sees no matching Allow-Origin. The response body is BLOCKED from JS. CORS error in console.',
    },
  ];
}

const SCENARIOS: Record<Mode, { label: string; description: string; build: () => Frame[] }> = {
  simple: { label: 'Simple GET', description: 'GET with no custom headers', build: buildSimple },
  preflight: { label: 'PUT with preflight', description: 'PUT + Authorization triggers OPTIONS', build: buildPreflight },
  blocked: { label: 'Blocked response', description: 'Server returns body but no Allow-Origin', build: buildBlocked },
};

export function CORSVisualizer() {
  const [mode, setMode] = useState<Mode>('simple');
  const timeline = useMemo(() => SCENARIOS[mode].build(), [mode]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="CORS"
      subtitle="Cross-Origin Resource Sharing: who's allowed to read responses across origins."
      actions={
        <StepControls
          step={step}
          totalSteps={timeline.length - 1}
          playing={playing}
          setStep={setStep}
          setPlaying={setPlaying}
          reset={() => { reset(); setStep(0); }}
        />
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-4">
          <Panel title="Scenario">
            <div className="p-2">
              {(Object.keys(SCENARIOS) as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); setStep(0); setPlaying(false); }}
                  className={cn(
                    'w-full text-left p-3 rounded-md border mb-1.5 transition-colors',
                    mode === m
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                      : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                  )}
                >
                  <p className={cn('text-[14px] font-medium', mode === m && 'text-[hsl(var(--primary))]')}>
                    {SCENARIOS[m].label}
                  </p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                    {SCENARIOS[m].description}
                  </p>
                </button>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Party label="Browser (app.example.com)" active={frame.active === 'browser'} />
            <Party label="Server (api.example.com)" active={frame.active === 'server'} />
          </div>

          {frame.request && (
            <Panel title={`Request - ${frame.request.method}`}>
              <pre className="p-4 text-[12.5px] font-mono leading-relaxed">
{`${frame.request.method} ${frame.request.url}
${frame.request.headers.join('\n')}`}
              </pre>
            </Panel>
          )}

          {frame.response && (
            <Panel
              title={`Response - ${frame.response.status}${
                frame.delivered === false ? ' (blocked by CORS)' : ''
              }`}
            >
              <pre
                className={cn(
                  'p-4 text-[12.5px] font-mono leading-relaxed',
                  frame.delivered === false && 'opacity-60 line-through',
                )}
              >
{`HTTP/2 ${frame.response.status}
${frame.response.headers.join('\n')}

${frame.response.body}`}
              </pre>
            </Panel>
          )}

          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text={VISUALIZER_ANSWERS.cors} />
        </div>
      </div>
    </VisualizerShell>
  );
}

function Party({ label, active }: { label: string; active: boolean }) {
  return (
    <motion.div
      animate={{ scale: active ? 1.02 : 1 }}
      className={cn(
        'p-3 rounded-md border text-[13px] font-medium text-center',
        active
          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))]'
          : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))] text-[hsl(var(--muted-foreground))]',
      )}
    >
      {label}
    </motion.div>
  );
}
