import { useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import { InterviewAnswer, Panel } from './_shared';
import { cn } from '../../lib/utils';

const PRESETS: { sel: string; gotcha: string }[] = [
  { sel: 'li:nth-child(2)', gotcha: 'Counts ALL siblings - if the 2nd child is not an <li>, nothing matches.' },
  { sel: 'li:nth-of-type(2)', gotcha: 'Counts only <li> siblings - the 2nd <li>, whatever sits between.' },
  { sel: 'p + p', gotcha: 'Adjacent sibling: a <p> DIRECTLY after another <p>. The first <p> never matches.' },
  { sel: 'p ~ p', gotcha: 'General sibling: every <p> after another <p>, not just adjacent.' },
  { sel: 'article > p', gotcha: 'Child combinator: only DIRECT children - the nested quote <p> is excluded.' },
  { sel: 'li:has(a)', gotcha: ':has() = "parent selector": list items that CONTAIN a link.' },
  { sel: 'li:not(.special)', gotcha: ':not() takes the selector\'s own specificity - handle with care.' },
  { sel: '.special', gotcha: 'Plain class - your baseline.' },
];

interface DemoNode {
  id: string;
  tag: string;
  cls?: string;
  label: string;
  depth: number;
}

// The rendered demo tree (mirrors the hidden real DOM used for matching).
const TREE: DemoNode[] = [
  { id: 'article', tag: 'article', label: '<article>', depth: 0 },
  { id: 'h2', tag: 'h2', label: '<h2> Title', depth: 1 },
  { id: 'p1', tag: 'p', label: '<p> intro paragraph', depth: 1 },
  { id: 'p2', tag: 'p', label: '<p> second paragraph', depth: 1 },
  { id: 'div', tag: 'div', label: '<div class="quote">', cls: 'quote', depth: 1 },
  { id: 'p3', tag: 'p', label: '<p> nested in the div', depth: 2 },
  { id: 'ul', tag: 'ul', label: '<ul>', depth: 1 },
  { id: 'li1', tag: 'li', label: '<li> plain item', depth: 2 },
  { id: 'span', tag: 'span', label: '<span> (a non-li child!)', depth: 2 },
  { id: 'li2', tag: 'li', label: '<li class="special"> with class', cls: 'special', depth: 2 },
  { id: 'li3', tag: 'li', label: '<li> containing <a> link', depth: 2 },
  { id: 'p4', tag: 'p', label: '<p> closing paragraph', depth: 1 },
];

function buildRealDom(): { root: HTMLElement; byId: Map<string, Element> } {
  const root = document.createElement('article');
  const byId = new Map<string, Element>();
  byId.set('article', root);
  const mk = (tag: string, id: string, parent: Element, cls?: string) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    parent.appendChild(el);
    byId.set(id, el);
    return el;
  };
  mk('h2', 'h2', root);
  mk('p', 'p1', root);
  mk('p', 'p2', root);
  const div = mk('div', 'div', root, 'quote');
  mk('p', 'p3', div);
  const ul = mk('ul', 'ul', root);
  mk('li', 'li1', ul);
  mk('span', 'span', ul);
  mk('li', 'li2', ul, 'special');
  const li3 = mk('li', 'li3', ul);
  li3.appendChild(document.createElement('a'));
  return { root, byId };
}

let REAL_DOM: { root: HTMLElement; byId: Map<string, Element> } | null = null;
function getRealDom() {
  if (!REAL_DOM) REAL_DOM = buildRealDom();
  return REAL_DOM;
}

export function SelectorPlaygroundVisualizer() {
  const [selector, setSelector] = useState('li:nth-child(2)');

  const { matches, error } = useMemo(() => {
    const { root, byId } = getRealDom();
    try {
      const found = new Set<string>();
      const matched = new Set(root.querySelectorAll(selector));
      for (const [id, el] of byId) {
        if (el !== root && matched.has(el)) found.add(id);
      }
      if (root.matches(selector)) found.add('article');
      return { matches: found, error: false };
    } catch {
      return { matches: new Set<string>(), error: true };
    }
  }, [selector]);

  const activePreset = PRESETS.find((p) => p.sel === selector);

  return (
    <VisualizerShell
      title="Selector playground"
      subtitle="Type a selector, watch the real matches light up - nth-child vs nth-of-type finally makes sense."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-2">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Panel title="Selector">
            <div className="p-4">
              <input
                value={selector}
                onChange={(e) => setSelector(e.target.value)}
                spellCheck={false}
                className={cn(
                  'w-full rounded-md border bg-[hsl(var(--surface))] px-3 py-2 font-mono text-[14px] focus-ring',
                  error ? 'border-[hsl(var(--danger))]' : 'border-[hsl(var(--border))]',
                )}
              />
              {error && (
                <p className="mt-1.5 font-mono text-[11px] text-[hsl(var(--danger))]">
                  ✗ invalid selector
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.sel}
                    onClick={() => setSelector(p.sel)}
                    className={cn(
                      'rounded-md border px-2 py-1 font-mono text-[11px] transition-colors focus-ring',
                      selector === p.sel
                        ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary))]'
                        : 'border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:border-[hsl(var(--primary)/0.4)]',
                    )}
                  >
                    {p.sel}
                  </button>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title={`Document tree - ${matches.size} match${matches.size === 1 ? '' : 'es'} (live querySelectorAll)`}>
            <div className="space-y-1 p-4 font-mono text-[12.5px]">
              {TREE.map((n) => {
                const hit = matches.has(n.id);
                return (
                  <div
                    key={n.id}
                    style={{ paddingLeft: n.depth * 22 }}
                    className="transition-all duration-200"
                  >
                    <span
                      className={cn(
                        'inline-block rounded px-1.5 py-0.5 transition-all duration-300',
                        hit
                          ? 'bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] ring-2 ring-[hsl(var(--primary)/0.45)] scale-[1.02]'
                          : 'text-[hsl(var(--muted-foreground))]',
                      )}
                    >
                      {n.label} {hit && '✓'}
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="What this selector teaches">
            <div className="p-4 text-[13.5px] leading-relaxed">
              {activePreset ? (
                <p>{activePreset.gotcha}</p>
              ) : (
                <p className="text-[hsl(var(--muted-foreground))]">
                  Custom selector - matching is run against a real detached DOM with
                  querySelectorAll, so what lights up is exactly what the browser would match.
                </p>
              )}
              <p className="mt-3 text-[12px] text-[hsl(var(--subtle-foreground))]">
                Note the <span className="font-mono">&lt;span&gt;</span> planted inside the{' '}
                <span className="font-mono">&lt;ul&gt;</span> - it exists purely to break your
                nth-child assumptions.
              </p>
            </div>
          </Panel>
          <InterviewAnswer text=":nth-child(n) matches an element that is the nth child of its parent counting ALL siblings, while :nth-of-type(n) counts only same-tag siblings - the classic gotcha when a stray element sits in the list. Combinators: space = any descendant, > = direct child, + = immediately adjacent sibling, ~ = any following sibling. Modern additions: :has() selects by descendants (the long-awaited 'parent selector') and :is()/:where() group selectors - :where() with zero specificity. All of this is testable in one line: el.matches(selector)." />
        </div>
      </div>
    </VisualizerShell>
  );
}
