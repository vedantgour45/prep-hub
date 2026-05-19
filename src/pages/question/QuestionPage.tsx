import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Sandpack,
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackConsole,
  useSandpack,
  type SandpackPredefinedTemplate,
} from '@codesandbox/sandpack-react';
import * as Accordion from '@radix-ui/react-accordion';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Copy,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Workflow,
} from 'lucide-react';
import { getQuestionById, getTopicById } from '../../data';
import { cn } from '../../lib/utils';
import type { PlaygroundLanguage, Question } from '../../types';

export function QuestionPage() {
  const { questionId } = useParams();
  const question = questionId ? getQuestionById(questionId) : undefined;
  const topic = question ? getTopicById(question.topicId) : undefined;

  if (!question || !topic) {
    return (
      <div className="surface mt-10 mx-auto max-w-md p-10 text-center">
        <h2 className="text-xl font-semibold">Question not found</h2>
        <Link
          to="/topics"
          className="mt-3 inline-block text-sm text-[hsl(var(--primary))] hover:underline"
        >
          ← Back to all topics
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-24 pt-6 px-2 max-w-7xl mx-auto">
      <Link
        to={`/topic/${topic.id}`}
        className="inline-flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        {topic.title}
      </Link>

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <DifficultyPill difficulty={question.difficulty} />
          <Meta icon={Clock} label={`${question.timeToComplete} min`} />
          <Meta icon={Star} label={`Frequency ${question.frequency}/5`} />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          {question.title}
        </h1>
        {question.tags && question.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {question.tags.map((tag) => (
              <span key={tag} className="text-xs text-[hsl(var(--subtle-foreground))]">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-8">
        <div className="space-y-8 min-w-0">
          <Section icon={Lightbulb} title="Answer">
            <p className="text-[15px] leading-[1.7] text-[hsl(var(--foreground))] whitespace-pre-wrap">
              {question.answer}
            </p>
          </Section>

          {question.codeSnippet && (
            <Section icon={Code2} title="Code snippet">
              <CodeSnippet code={question.codeSnippet} />
            </Section>
          )}

          {question.playground && (
            <Section icon={Sparkles} title="Playground">
              <PlaygroundEmbed
                language={question.playground.language}
                files={question.playground.files}
              />
            </Section>
          )}

          {question.realWorldUsage && (
            <Section icon={Workflow} title="Real-world usage">
              <p className="text-[14px] leading-[1.7] text-[hsl(var(--muted-foreground))]">
                {question.realWorldUsage}
              </p>
            </Section>
          )}

          {question.commonMistakes && question.commonMistakes.length > 0 && (
            <Section icon={AlertTriangle} title="Common mistakes">
              <ul className="space-y-2">
                {question.commonMistakes.map((m, i) => (
                  <li key={i} className="flex gap-3 text-[14px] leading-[1.65] text-[hsl(var(--foreground))]">
                    <span className="shrink-0 mt-[10px] w-1 h-1 rounded-full bg-[hsl(var(--danger))]" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <aside className="space-y-6">
          {question.relatedVisualizer && (
            <Link
              to={question.relatedVisualizer}
              state={{ fromTopicId: question.topicId, fromQuestionId: question.id }}
              className="surface block p-4 hover:border-[hsl(var(--primary))] transition-colors"
            >
              <p className="text-xs uppercase tracking-[0.14em] text-[hsl(var(--subtle-foreground))]">
                Visualize this
              </p>
              <p className="mt-1 font-medium text-[hsl(var(--primary))]">
                Open the visualizer →
              </p>
            </Link>
          )}

          {question.followUps && question.followUps.length > 0 && (
            <div>
              <h2 className="text-xs uppercase tracking-[0.14em] text-[hsl(var(--subtle-foreground))] mb-2 px-1">
                Follow-ups
              </h2>
              <Accordion.Root
                type="multiple"
                className="surface divide-y divide-[hsl(var(--border-soft))] overflow-hidden"
              >
                {question.followUps.map((f, i) => (
                  <Accordion.Item key={i} value={`item-${i}`}>
                    <Accordion.Header>
                      <Accordion.Trigger
                        className={cn(
                          'group w-full flex items-center justify-between gap-3 px-4 py-3 text-left',
                          'text-[13.5px] font-medium leading-snug',
                          'hover:text-[hsl(var(--primary))] transition-colors',
                        )}
                      >
                        <span>{f.question}</span>
                        <ChevronDown
                          className={cn(
                            'shrink-0 w-4 h-4 text-[hsl(var(--subtle-foreground))]',
                            'transition-transform duration-200',
                            'group-data-[state=open]:rotate-180',
                            'group-data-[state=open]:text-[hsl(var(--primary))]',
                          )}
                        />
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
                      <div className="px-4 pb-4 pt-0 text-[13.5px] leading-[1.65] text-[hsl(var(--muted-foreground))]">
                        {f.answer}
                      </div>
                    </Accordion.Content>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-[hsl(var(--primary))]" />
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function DifficultyPill({ difficulty }: { difficulty: Question['difficulty'] }) {
  const styles = {
    Easy: 'text-emerald-700 bg-emerald-50 ring-emerald-200',
    Medium: 'text-amber-700 bg-amber-50 ring-amber-200',
    Hard: 'text-rose-700 bg-rose-50 ring-rose-200',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ring-1',
        styles[difficulty],
      )}
    >
      {difficulty}
    </span>
  );
}

function Meta({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[hsl(var(--subtle-foreground))]">
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}

function CodeSnippet({ code }: { code: string }) {
  return (
    <div
      className={cn(
        'dark-code-snippet relative group rounded-xl overflow-hidden',
        'bg-[hsl(230_30%_10%)] border border-[hsl(230_25%_18%)] shadow-sm',
      )}
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-[hsl(230_25%_18%)] bg-[hsl(230_30%_8%)]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[hsl(0_50%_55%)]/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-[hsl(40_70%_55%)]/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-[hsl(140_45%_55%)]/70" />
        </div>
        <CopyButton
          text={code}
          className={cn(
            'opacity-60 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity',
            'bg-transparent border-[hsl(230_25%_22%)]',
            'text-[hsl(220_15%_70%)] hover:bg-[hsl(230_25%_18%)] hover:text-[hsl(220_15%_95%)]',
          )}
        />
      </div>

      <pre className="overflow-x-auto p-4 text-[13px] leading-[1.65] font-mono">
        <code className="text-[hsl(220_15%_88%)]">{code}</code>
      </pre>
    </div>
  );
}

function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* swallow */
    }
  };
  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={copied ? 'Copied' : 'Copy code'}
      title={copied ? 'Copied' : 'Copy code'}
      className={cn(
        'inline-flex items-center justify-center w-8 h-8 rounded-md',
        'bg-[hsl(var(--surface))] border border-[hsl(var(--border))]',
        'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
        'transition-colors',
        className,
      )}
    >
      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

interface PlaygroundEmbedProps {
  language: PlaygroundLanguage;
  files: Record<string, string>;
}

const TEMPLATE_BY_LANGUAGE: Record<PlaygroundLanguage, SandpackPredefinedTemplate> = {
  react: 'react',
  javascript: 'vanilla',
  typescript: 'vanilla-ts',
  html: 'static',
  css: 'static',
  none: 'vanilla',
};

function PlaygroundEmbed({ language, files }: PlaygroundEmbedProps) {
  const template = TEMPLATE_BY_LANGUAGE[language] ?? 'vanilla';
  const isScriptOnly = language === 'javascript' || language === 'typescript';

  const sandpackFiles = useMemo(() => {
    const out: Record<string, { code: string }> = {};
    for (const [path, code] of Object.entries(files)) {
      out[path] = { code };
    }
    return out;
  }, [files]);

  if (isScriptOnly) {
    return (
      <div className="rounded-lg overflow-hidden border border-[hsl(var(--border))]">
        <SandpackProvider template={template} files={sandpackFiles}>
          <ScriptToolbar />
          <SandpackLayout>
            <SandpackCodeEditor
              showLineNumbers
              showTabs={Object.keys(files).length > 1}
              wrapContent
              style={{ height: 480, flexGrow: 1, flexBasis: 0, minWidth: 0 }}
            />
            <SandpackConsole
              showHeader
              standalone
              style={{ height: 480, flexGrow: 1, flexBasis: 0, minWidth: 0 }}
            />
          </SandpackLayout>
        </SandpackProvider>
      </div>
    );
  }

  return (
    <div className="rounded-lg overflow-hidden border border-[hsl(var(--border))]">
      <Sandpack
        template={template}
        files={sandpackFiles}
        options={{
          showLineNumbers: true,
          showTabs: Object.keys(files).length > 1,
          editorHeight: 540,
          editorWidthPercentage: 50,
          showConsole: true,
          showConsoleButton: true,
          showRefreshButton: true,
          wrapContent: true,
        }}
      />
    </div>
  );
}

function ScriptToolbar() {
  const { sandpack } = useSandpack();
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[hsl(var(--surface-muted))] border-b border-[hsl(var(--border-soft))]">
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
        Editor + Console
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => sandpack.resetAllFiles()}
          className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-xs text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--surface))]"
          title="Reset to initial code"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <button
          type="button"
          onClick={() => sandpack.runSandpack()}
          className="inline-flex items-center gap-1 h-7 px-3 rounded-md bg-[hsl(var(--primary))] text-white text-xs font-medium"
          title="Run the code and refresh the console"
        >
          <Play className="w-3.5 h-3.5" />
          Run
        </button>
      </div>
    </div>
  );
}
