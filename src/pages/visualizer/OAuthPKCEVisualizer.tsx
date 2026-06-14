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

type Loc = 'spa' | 'auth' | 'api' | 'attacker';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'spa' | 'auth' | 'api' | 'attacker' | null;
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
    caption:
      'A SPA wants to log a user in via an identity provider WITHOUT ever seeing their password. Authorization Code flow + PKCE.',
    actor: null,
    activeId: null,
  });

  push({
    items: [
      it('ver', 'code_verifier (random secret) 🔒', 'spa', 'success'),
      it('chal', 'code_challenge = SHA256(verifier)', 'spa', 'primary'),
    ],
    actor: 'spa',
    activeId: 'ver',
    caption:
      'PKCE setup: the SPA generates a random code_verifier - it NEVER leaves the app - and derives a hashed code_challenge from it.',
  });
  push({
    items: [
      it('ver', 'code_verifier 🔒 (stays home)', 'spa', 'success'),
      it('chal', 'code_challenge', 'auth', 'primary'),
    ],
    actor: 'spa',
    activeId: 'chal',
    caption:
      '→ Redirect to the auth server: /authorize?client_id&redirect_uri&code_challenge. Only the HASH travels - useless to an eavesdropper.',
  });
  push({
    items: [
      it('ver', 'code_verifier 🔒', 'spa', 'success'),
      it('chal', 'code_challenge (stored)', 'auth', 'primary'),
      it('login', 'user logs in on the IdP page ✓', 'auth', 'neutral'),
    ],
    actor: 'auth',
    activeId: 'login',
    caption:
      'The USER authenticates directly with the identity provider - credentials never touch the SPA. The auth server remembers the challenge.',
  });
  push({
    items: [
      it('ver', 'code_verifier 🔒', 'spa', 'success'),
      it('chal', 'code_challenge (stored)', 'auth', 'primary'),
      it('code', 'authorization code (one-time)', 'spa', 'warning'),
    ],
    actor: 'auth',
    activeId: 'code',
    caption:
      '→ The auth server redirects back with a short-lived, one-time authorization code in the URL.',
  });
  push({
    items: [
      it('chal', 'code_challenge (stored)', 'auth', 'primary'),
      it('code', 'code + code_verifier', 'auth', 'warning'),
    ],
    actor: 'spa',
    activeId: 'code',
    caption:
      '→ Token exchange: the SPA POSTs the code AND the original verifier. The auth server hashes the verifier and compares it with the stored challenge.',
  });
  push({
    items: [
      it('tok', 'access_token (short-lived)', 'spa', 'success'),
      it('ref', 'refresh_token (rotating)', 'spa', 'neutral'),
    ],
    actor: 'auth',
    activeId: 'tok',
    caption:
      'SHA256(verifier) === challenge ✓ - tokens travel back: a short-lived access token and a rotating refresh token.',
  });
  push({
    items: [
      it('tok', 'access_token', 'spa', 'success'),
      it('req', 'GET /me · Authorization: Bearer …', 'api', 'primary'),
    ],
    actor: 'spa',
    activeId: 'req',
    caption: 'API calls carry the Bearer token; the API validates the signature and scopes, then answers.',
  });
  push({
    items: [
      it('tok', 'access_token', 'spa', 'success'),
      it('stolen', 'intercepted authorization code 😈', 'attacker', 'danger'),
    ],
    actor: 'attacker',
    activeId: 'stolen',
    caption:
      'ATTACK: suppose malware intercepted the redirect and stole the authorization code…',
  });
  push({
    items: [
      it('tok', 'access_token', 'spa', 'success'),
      it('stolen', 'code WITHOUT verifier → ✗ REJECTED', 'attacker', 'danger'),
    ],
    actor: 'auth',
    activeId: 'stolen',
    caption:
      '→ The attacker\'s token exchange BOUNCES: no code_verifier, no match with the challenge. THIS is what PKCE adds - a stolen code is worthless.',
  });
  push({
    caption:
      'This is also why the old implicit flow (tokens directly in the URL fragment) is deprecated: tokens in URLs leak via history and referrers, with no verifier to protect them. Auth code + PKCE is the standard for SPAs and mobile apps.',
  });

  return frames;
}

export function OAuthPKCEVisualizer() {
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
      title="OAuth 2.0 + PKCE"
      subtitle="The authorization-code dance - and why a stolen code is useless without the verifier."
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
          <InterviewAnswer text="The authorization-code flow keeps user credentials at the identity provider: the app receives a one-time code via redirect and exchanges it for tokens server-side. PKCE extends this for public clients (SPAs, mobile) that can't hold a client secret: the app generates a random code_verifier, sends only its SHA-256 hash (code_challenge) with the authorize request, and must present the original verifier at token exchange - so an intercepted code can't be redeemed. Access tokens stay short-lived; refresh tokens rotate; the implicit flow is deprecated because it exposed tokens in URLs without any of this protection." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="Three parties (+ one attacker)">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="SPA" active={frame.actor === 'spa'} />
                <Actor label="Auth server" active={frame.actor === 'auth'} />
                <Actor label="API" active={frame.actor === 'api'} />
                <Actor label="Attacker" active={frame.actor === 'attacker'} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="SPA (public client)" direction="col" minH="min-h-[110px]" empty="-">
                  {inZone('spa')}
                </FlowZone>
                <FlowZone title="Authorization server" hint="the identity provider" direction="col" minH="min-h-[110px]" empty="-">
                  {inZone('auth')}
                </FlowZone>
                <FlowZone title="Resource API" direction="col" minH="min-h-[72px]" empty="-">
                  {inZone('api')}
                </FlowZone>
                <FlowZone
                  title="Attacker"
                  direction="col"
                  minH="min-h-[72px]"
                  highlight={frame.items.some((i) => i.loc === 'attacker')}
                  empty="lurking…"
                >
                  {inZone('attacker')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
