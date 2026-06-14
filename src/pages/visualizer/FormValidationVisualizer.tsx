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

type Loc = 'form' | 'gate' | 'server' | 'bounced';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'user' | 'validator' | 'server' | null;
  activeId: string | null;
}

const it = (id: string, label: string, loc: Loc, tone: FlowTone): Item => ({
  id,
  label,
  loc,
  tone,
});

function buildTimeline(novalidate: boolean): Frame[] {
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
    items: [
      it('email', 'email: "ada@" (required, type=email)', 'form', 'warning'),
      it('pw', 'password: "hunter2!" (minlength=8)', 'form', 'success'),
      it('user', 'username: "ada_l" (pattern=[a-z_]+)', 'form', 'success'),
    ],
    caption: novalidate
      ? 'Same form, but the <form> has the novalidate attribute. Submit…'
      : 'Three fields with native constraints. The email is malformed. Submit…',
    actor: null,
    activeId: null,
  });

  if (novalidate) {
    push({
      items: [
        it('email', 'email: "ada@" - never checked', 'gate', 'warning'),
        it('pw', 'password ✓', 'gate', 'success'),
        it('user', 'username ✓', 'gate', 'success'),
      ],
      actor: 'user',
      caption: 'novalidate removes the browser\'s gate entirely - no checks run on submit.',
    });
    push({
      items: [it('all', 'POST with INVALID email 😬', 'server', 'danger')],
      actor: 'server',
      activeId: 'all',
      caption:
        '→ The invalid data sails straight to the server. Frameworks often set novalidate to run custom validation - fine, IF that validation exists.',
    });
    push({
      caption:
        'The eternal rule: client-side validation (native or custom) is UX, not security. The server must validate everything again - any client check can be bypassed with devtools or curl.',
    });
  } else {
    push({
      items: [
        it('email', 'email: "ada@" → checking…', 'gate', 'warning'),
        it('pw', 'password: ✓ valid', 'form', 'success'),
        it('user', 'username: ✓ valid', 'form', 'success'),
      ],
      actor: 'validator',
      activeId: 'email',
      caption:
        '→ Submit triggers constraint validation: the browser visits each field in DOM order. The email fails type=email…',
    });
    push({
      items: [
        it('email', 'email ✗ "Please include an @…"', 'bounced', 'danger'),
        it('pw', 'password ✓', 'form', 'success'),
        it('user', 'username ✓', 'form', 'success'),
      ],
      actor: 'validator',
      activeId: 'email',
      caption:
        '→ Submission BLOCKED. The field gets :invalid (stylable as :user-invalid to avoid red-on-first-load), an `invalid` event fires, and the native validationMessage bubble shows - free, localized, accessible.',
    });
    push({
      items: [
        it('email', 'email: "ada@lovelace.dev" ✓ fixed', 'form', 'success'),
        it('pw', 'password ✓', 'form', 'success'),
        it('user', 'username ✓', 'form', 'success'),
      ],
      actor: 'user',
      activeId: 'email',
      caption: 'The user fixes the email. Resubmit…',
    });
    push({
      items: [it('all', 'POST - all constraints satisfied ✓', 'server', 'success')],
      actor: 'server',
      activeId: 'all',
      caption:
        '→ Every field passes the gate; the form posts. JS hooks for the same machinery: checkValidity() (silent), reportValidity() (shows bubbles), setCustomValidity() for custom rules.',
    });
    push({
      caption:
        'Still validate on the server - the browser gate is UX. But required/type/pattern/min/max give you accessible, zero-JS validation as the baseline layer.',
    });
  }

  return frames;
}

export function FormValidationVisualizer() {
  const [novalidate, setNovalidate] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(novalidate);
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
      title="Native form validation"
      subtitle="The browser's constraint gate: required, type, pattern - and why the server still re-checks everything."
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

      <div className="mt-4 flex gap-2">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            onClick={() => {
              setNovalidate(v);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 font-mono text-[12px] transition-colors focus-ring',
              novalidate === v
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {v ? '<form novalidate>' : '<form> (native validation)'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="The markup">
            <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-[1.7] text-[hsl(var(--foreground))]">
              <code>{`<form${novalidate ? ' novalidate' : ''}>\n  <input type="email" required />\n  <input type="password"\n         minlength="8" required />\n  <input pattern="[a-z_]+" />\n  <button>Sign up</button>\n</form>`}</code>
            </pre>
          </Panel>
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="Native constraint validation runs on submit: fields with required, type, pattern, min/maxlength are checked in order, submission is blocked on the first failures, :invalid/:user-invalid pseudo-classes apply, and localized validationMessage bubbles show - accessible validation with zero JavaScript. The JS API mirrors it: checkValidity() tests silently, reportValidity() shows the UI, setCustomValidity() adds custom rules, and novalidate opts out for custom implementations. Client validation is UX only - the server must independently validate, since any client check is bypassable." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Submit pipeline">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="User" active={frame.actor === 'user'} />
                <Actor label="Constraint validator" active={frame.actor === 'validator'} />
                <Actor label="Server" active={frame.actor === 'server'} />
              </div>
              <FlowZone title="Form fields" direction="col" minH="min-h-[88px]" empty="-">
                {inZone('form')}
              </FlowZone>
              <div className="mt-3">
                <FlowZone
                  title={novalidate ? 'Validation gate - REMOVED (novalidate)' : 'Validation gate'}
                  direction="col"
                  minH="min-h-[52px]"
                  highlight={frame.items.some((i) => i.loc === 'gate')}
                  empty="·"
                >
                  {inZone('gate')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="⛔ blocked + message" direction="col" minH="min-h-[56px]" empty="·">
                  {inZone('bounced')}
                </FlowZone>
                <FlowZone title="Server" direction="col" minH="min-h-[56px]" empty="no submission yet">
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
