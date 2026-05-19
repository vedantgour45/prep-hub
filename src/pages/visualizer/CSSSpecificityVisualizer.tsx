import { useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { VISUALIZER_ANSWERS } from '../../data/visualizerAnswers';
import { Caption, InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

interface Rule {
  selector: string;
  color: string;
  inline?: boolean;
}

function score(selector: string, inline: boolean): [number, number, number, number] {
  if (inline) return [1, 0, 0, 0];
  const ids = (selector.match(/#/g) || []).length;
  const classesAttrs =
    (selector.match(/\./g) || []).length +
    (selector.match(/\[/g) || []).length +
    (selector.match(/:[a-z-]+(?!:)/g) || []).length;
  const elements =
    (selector.match(/\b[a-z]+(?![\w-]*[#.\[:])/g) || []).filter(
      (m) => !['and', 'or', 'not', 'is', 'where'].includes(m),
    ).length +
    (selector.match(/::[a-z-]+/g) || []).length;
  return [0, ids, classesAttrs, elements];
}

function compareScore(a: number[], b: number[]) {
  for (let i = 0; i < 4; i++) {
    if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  }
  return 0;
}

export function CSSSpecificityVisualizer() {
  const [rules] = useState<Rule[]>([
    { selector: 'p', color: 'black' },
    { selector: '.text', color: 'blue' },
    { selector: '#unique', color: 'green' },
    { selector: 'p.text', color: 'orange' },
    { selector: '', color: 'red', inline: true },
  ]);

  const computed = useMemo(() => {
    return rules.map((r, i) => ({
      ...r,
      index: i,
      score: score(r.selector, r.inline ?? false),
    }));
  }, [rules]);

  const winner = useMemo(() => {
    return [...computed].sort((a, b) => {
      const cmp = compareScore(b.score, a.score);
      if (cmp !== 0) return cmp;
      return b.index - a.index; // later wins on equal specificity
    })[0];
  }, [computed]);

  return (
    <VisualizerShell
      title="CSS specificity"
      subtitle="Each selector gets a 4-part score. Higher score wins; equal scores tiebreak on source order."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <Panel title="Selectors competing for the same <p>">
            <div className="p-4 space-y-2">
              {computed.map((r) => (
                <div
                  key={r.index}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-md border',
                    winner.index === r.index
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]'
                      : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))]',
                  )}
                >
                  <span className="font-mono text-[13px] flex-1">
                    {r.inline ? 'style="…"' : r.selector || '∅'}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-mono text-[12px] tabular-nums px-2 py-0.5 rounded bg-[hsl(var(--surface-muted))]"
                    title="inline · ids · classes/attrs/pseudo · elements/pseudo-elements"
                  >
                    {r.score.join(',')}
                  </span>
                  <span
                    className="inline-block w-5 h-5 rounded border border-[hsl(var(--border))]"
                    style={{ background: r.color }}
                  />
                  {winner.index === r.index && (
                    <span className="text-[10px] uppercase tracking-wider text-[hsl(var(--primary))]">
                      ✓ wins
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Panel>

          <div className="mt-4 surface p-6 text-center">
            <p className="text-xs uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              rendered &lt;p&gt; color
            </p>
            <p
              className="mt-2 text-4xl font-semibold"
              style={{ color: winner.color }}
            >
              Hello, specificity.
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Score breakdown">
            <div className="p-4 text-[13px] leading-relaxed text-[hsl(var(--muted-foreground))]">
              <p>Read scores left→right:</p>
              <ul className="mt-2 space-y-1">
                <li><strong>inline</strong> · style attribute</li>
                <li><strong>ids</strong> · #foo</li>
                <li><strong>classes / attrs / pseudo-class</strong> · .x, [x], :hover</li>
                <li><strong>elements / pseudo-element</strong> · div, ::before</li>
              </ul>
              <p className="mt-3">!important and the cascade layer ordering beat all of this — but use sparingly.</p>
            </div>
          </Panel>
          <Caption
            step={rules.length}
            text={`Winner: ${winner.inline ? 'inline style' : winner.selector}. Score ${winner.score.join(',')} — ${winner.color}.`}
          />
          <InterviewAnswer text={VISUALIZER_ANSWERS['css-specificity']} />
        </div>
      </div>
    </VisualizerShell>
  );
}
