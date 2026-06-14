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

type Loc = 'page' | 'boundary' | 'shadow' | 'slot' | 'bounced';

interface Item {
  id: string;
  label: string;
  loc: Loc;
  tone: FlowTone;
}

interface Frame {
  items: Item[];
  caption: string;
  actor: 'page' | 'component' | 'boundary' | null;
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
    items: [
      it('host', '<user-card> host element', 'page', 'primary'),
      it('content', '<span slot="name">Ada</span> (light DOM)', 'page', 'warning'),
    ],
    caption: 'A custom element sits in the page with some light-DOM content inside it.',
    actor: null,
    activeId: null,
  });

  push({
    items: [
      it('host', '<user-card>', 'page', 'primary'),
      it('content', '<span slot="name">Ada</span>', 'page', 'warning'),
      it('root', 'attachShadow({ mode: "open" })', 'shadow', 'success'),
      it('inner', 'internal <h2> + <slot name="name">', 'shadow', 'success'),
      it('istyle', 'internal: h2 { color: teal }', 'shadow', 'success'),
    ],
    actor: 'component',
    activeId: 'root',
    caption:
      'attachShadow creates a shadow root - a private DOM subtree with its own internal structure and styles, sealed behind the boundary.',
  });
  push({
    items: [
      it('host', '<user-card>', 'page', 'primary'),
      it('content', '<span slot="name">Ada</span>', 'page', 'warning'),
      it('pstyle', 'page style: h2 { color: red }', 'boundary', 'danger'),
      it('inner', 'internal <h2> + <slot>', 'shadow', 'success'),
      it('istyle', 'internal: h2 { color: teal }', 'shadow', 'success'),
    ],
    actor: 'page',
    activeId: 'pstyle',
    caption: 'The page declares h2 { color: red }. The style chip heads for the component…',
  });
  push({
    items: [
      it('host', '<user-card>', 'page', 'primary'),
      it('content', '<span slot="name">Ada</span>', 'page', 'warning'),
      it('pstyle', 'h2 { color: red } ✗ BOUNCED', 'bounced', 'danger'),
      it('inner', 'internal <h2> stays TEAL', 'shadow', 'success'),
      it('istyle', 'internal: h2 { color: teal }', 'shadow', 'success'),
    ],
    actor: 'boundary',
    activeId: 'pstyle',
    caption:
      '→ BLOCKED at the boundary. Page selectors cannot reach into a shadow tree - and internal styles can\'t leak out either. Encapsulation both ways. (This is how <video> controls survive your CSS reset.)',
  });
  push({
    items: [
      it('host', '<user-card>', 'page', 'primary'),
      it('pstyle', '✗', 'bounced', 'danger'),
      it('inner', 'internal <h2> + <slot>', 'shadow', 'success'),
      it('istyle', 'internal styles', 'shadow', 'success'),
      it('content', '"Ada" projected through <slot name="name">', 'slot', 'warning'),
    ],
    actor: 'component',
    activeId: 'content',
    caption:
      '→ The light-DOM content travels through the SLOT gate into the shadow layout. Crucially it remains a light-DOM node: the PAGE still styles it. Composition without surrendering control.',
  });
  push({
    items: [
      it('host', '<user-card>', 'page', 'primary'),
      it('inner', 'internal <h2>', 'shadow', 'success'),
      it('content', '"Ada" (slotted)', 'slot', 'warning'),
      it('cvar', '--accent: purple ✓ passes through!', 'shadow', 'primary'),
    ],
    actor: 'page',
    activeId: 'cvar',
    caption:
      '→ The exception: CSS CUSTOM PROPERTIES inherit straight through the boundary. That\'s the official theming API - components expose --vars, pages set them. (::part() is the other sanctioned hole.)',
  });
  push({
    caption:
      'Shadow DOM = style/DOM encapsulation, <slot> = composition, custom properties + ::part = the controlled theming surface. Together with custom elements and templates, that\'s Web Components.',
  });

  return frames;
}

export function ShadowDOMVisualizer() {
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
      title="Shadow DOM & slots"
      subtitle="Styles bounce off the boundary; slotted content passes through; CSS variables are the sanctioned exception."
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
          <InterviewAnswer text="Shadow DOM gives an element a private subtree whose styles and structure are encapsulated: page selectors can't reach in, internal styles can't leak out. Light-DOM children are projected into the shadow layout through <slot> elements while remaining styleable by the page - that's the composition model. Theming crosses the boundary only through sanctioned channels: inherited CSS custom properties and ::part(). It's how built-in controls like <video> stay unbreakable, and the foundation of Web Components." />
        </div>

        <div className="lg:col-span-7">
          <Panel title="The boundary">
            <FlowBoard className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
                <Actor label="Page" active={frame.actor === 'page'} />
                <Actor label="Shadow boundary" active={frame.actor === 'boundary'} />
                <Actor label="Component" active={frame.actor === 'component'} />
              </div>
              <FlowZone title="Light DOM (the page)" direction="row" minH="min-h-[64px]" empty="-">
                {inZone('page')}
              </FlowZone>
              <div className="mt-3">
                <FlowZone
                  title="═══ shadow boundary ═══"
                  direction="row"
                  minH="min-h-[44px]"
                  highlight={frame.items.some((i) => i.loc === 'boundary')}
                  empty="·"
                >
                  {inZone('boundary')}
                </FlowZone>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FlowZone title="Shadow root (private)" direction="col" minH="min-h-[96px]" empty="no shadow root yet">
                  {inZone('shadow')}
                </FlowZone>
                <FlowZone title="<slot> - projected content" direction="col" minH="min-h-[96px]" empty="nothing slotted">
                  {inZone('slot')}
                </FlowZone>
              </div>
              <div className="mt-3">
                <FlowZone
                  title="⛔ bounced at the boundary"
                  direction="row"
                  minH="min-h-[44px]"
                  highlight={frame.items.some((i) => i.loc === 'bounced')}
                  empty="·"
                >
                  {inZone('bounced')}
                </FlowZone>
              </div>
            </FlowBoard>
          </Panel>
        </div>
      </div>
    </VisualizerShell>
  );
}
