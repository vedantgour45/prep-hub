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

type Loc = 'jar' | 'request' | 'blocked' | 'stolen';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
  reason?: string;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'browser' | 'gate' | 'attacker' | null;
  activeId: string | null;
}

type Scenario = 'same-site' | 'cross-link' | 'cross-post' | 'xss' | 'http';

const it = (id: string, label: string, loc: Loc, tone: FlowTone, reason?: string): Item => ({
  id,
  label,
  loc,
  tone,
  reason,
});

const JAR: Item[] = [
  it('lax', 'session · SameSite=Lax', 'jar', 'primary'),
  it('strict', 'csrf-shield · SameSite=Strict', 'jar', 'success'),
  it('none', 'tracker · SameSite=None; Secure', 'jar', 'warning'),
  it('httponly', 'auth · HttpOnly; Lax', 'jar', 'neutral'),
];

function buildTimeline(scenario: Scenario): Frame[] {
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
    items: JAR,
    caption: 'Four cookies for site-a.com with different attributes. Run the scenario and watch which jump onto the request.',
    actor: null,
    activeId: null,
  });

  if (scenario === 'same-site') {
    push({
      items: [
        it('lax', 'session ✓', 'request', 'primary'),
        it('strict', 'csrf-shield ✓', 'request', 'success'),
        it('none', 'tracker ✓', 'request', 'warning'),
        it('httponly', 'auth ✓', 'request', 'neutral'),
      ],
      actor: 'browser',
      caption:
        'Same-site navigation (site-a.com → site-a.com): ALL cookies attach. SameSite only restricts CROSS-site sending.',
    });
  } else if (scenario === 'cross-link') {
    push({
      items: [
        it('lax', 'session ✓ (top-level GET)', 'request', 'primary'),
        it('strict', 'csrf-shield ✗', 'blocked', 'success', 'Strict: never cross-site'),
        it('none', 'tracker ✓', 'request', 'warning'),
        it('httponly', 'auth ✓ (it is Lax)', 'request', 'neutral'),
      ],
      actor: 'gate',
      activeId: 'strict',
      caption:
        'User clicks a link on evil.com leading to site-a.com. Lax cookies attach on top-level GET navigations - so you stay logged in following links - but Strict stays home even for that. THE Lax-vs-Strict difference.',
    });
    push({
      caption:
        'Consequence: with Strict session cookies, users following an email link arrive logged OUT. That\'s why Lax is the default and Strict is reserved for high-risk actions.',
    });
  } else if (scenario === 'cross-post') {
    push({
      items: [
        it('lax', 'session ✗', 'blocked', 'primary', 'Lax blocks cross-site POST'),
        it('strict', 'csrf-shield ✗', 'blocked', 'success', 'Strict blocks all cross-site'),
        it('none', 'tracker ✓ (None+Secure)', 'request', 'warning'),
        it('httponly', 'auth ✗', 'blocked', 'neutral', 'Lax blocks cross-site POST'),
      ],
      actor: 'gate',
      activeId: 'lax',
      caption:
        'evil.com submits a hidden POST form to site-a.com/transfer (classic CSRF). Lax and Strict cookies are BLOCKED at the gate - the forged request arrives without a session. CSRF largely neutralized.',
    });
    push({
      caption:
        'Only SameSite=None cookies attach cross-site - and they MUST be Secure. This is why SameSite is the first line of CSRF defense (tokens remain the belt-and-braces).',
    });
  } else if (scenario === 'xss') {
    push({
      items: [
        it('lax', "session → stolen 😱", 'stolen', 'danger'),
        it('strict', "csrf-shield → stolen 😱", 'stolen', 'danger'),
        it('none', "tracker → stolen 😱", 'stolen', 'danger'),
        it('httponly', 'auth - INVISIBLE to JS 🛡', 'jar', 'success'),
      ],
      actor: 'attacker',
      activeId: 'httponly',
      caption:
        'An XSS payload runs document.cookie. Every script-readable cookie is exfiltrated - but the HttpOnly cookie is cloaked: JavaScript simply cannot see it. The session survives the XSS.',
    });
    push({
      caption:
        'HttpOnly defends the cookie VALUE, not the user - injected script can still act as the user while the page is open. Fix the XSS; HttpOnly limits the blast radius.',
    });
  } else {
    push({
      items: [
        it('lax', 'session ✓ (no Secure flag)', 'request', 'primary'),
        it('strict', 'csrf-shield ✓', 'request', 'success'),
        it('none', 'tracker ✗', 'blocked', 'warning', 'Secure: HTTPS only'),
        it('httponly', 'auth ✓', 'request', 'neutral'),
      ],
      actor: 'gate',
      activeId: 'none',
      caption:
        'The request goes over plain http:// - the Secure cookie refuses to travel on an unencrypted channel. (Cookies without Secure would leak to anyone sniffing the network.)',
    });
    push({
      caption:
        'Recommended session-cookie recipe: HttpOnly + Secure + SameSite=Lax (Strict for the sensitive-action cookie) + __Host- prefix. Memorize that line for interviews.',
    });
  }

  return frames;
}

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'same-site', label: 'Same-site nav' },
  { id: 'cross-link', label: 'Cross-site link (GET)' },
  { id: 'cross-post', label: 'Cross-site POST (CSRF)' },
  { id: 'xss', label: 'XSS reads document.cookie' },
  { id: 'http', label: 'Plain http://' },
];

export function CookieAttributesVisualizer() {
  const [scenario, setScenario] = useState<Scenario>('same-site');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  const timeline = buildTimeline(scenario);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[Math.min(step, timeline.length - 1)];

  const inZone = (loc: Loc) =>
    frame.items
      .filter((i) => i.loc === loc)
      .map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          <span className="flex flex-wrap items-center gap-1.5">
            {i.label}
            {i.reason && (
              <span className="font-mono text-[10px] opacity-70">({i.reason})</span>
            )}
          </span>
        </FlowItem>
      ));

  return (
    <VisualizerShell
      title="Cookie attributes"
      subtitle="SameSite, HttpOnly, Secure - which cookies travel, which stay home, which are invisible."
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
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setScenario(s.id);
              setStep(0);
              setPlaying(false);
            }}
            className={cn(
              'h-9 rounded-md border px-3 text-[12px] font-medium transition-colors focus-ring',
              scenario === s.id
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] border-[hsl(var(--primary))]'
                : 'bg-[hsl(var(--surface))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]',
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="SameSite controls cross-site sending: Strict never attaches cross-site, Lax (the default) allows top-level GET navigations so links keep you logged in, None attaches everywhere but requires Secure - making SameSite the primary CSRF defense. HttpOnly hides the cookie from document.cookie so XSS can't exfiltrate it; Secure restricts it to HTTPS. The standard session recipe: HttpOnly + Secure + SameSite=Lax, with a __Host- prefix to lock path and domain." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Cookie jar → outgoing request">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Browser" active={frame.actor === 'browser'} />
                <Actor label="Attribute gate" active={frame.actor === 'gate'} />
                <Actor label="XSS script" active={frame.actor === 'attacker'} />
              </div>
              <FlowZone title="Cookie jar (site-a.com)" direction="col" minH="min-h-[100px]" empty="-">
                {inZone('jar')}
              </FlowZone>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="Attached to request →" direction="col" minH="min-h-[88px]" empty="none attach">
                  {inZone('request')}
                </FlowZone>
                <FlowZone
                  title="⛔ blocked at the gate"
                  direction="col"
                  minH="min-h-[88px]"
                  highlight={frame.items.some((i) => i.loc === 'blocked')}
                  empty="·"
                >
                  {inZone('blocked')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="😈 exfiltrated by script"
                  direction="row"
                  highlight={frame.items.some((i) => i.loc === 'stolen')}
                  empty="·"
                >
                  {inZone('stolen')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
