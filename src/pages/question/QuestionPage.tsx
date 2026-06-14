import { useEffect, useMemo, useState, Fragment } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Sandpack,
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackConsole,
  SandpackPreview,
  useSandpack,
  type SandpackPredefinedTemplate,
  type SandpackTheme,
} from "@codesandbox/sandpack-react";
import * as Accordion from "@radix-ui/react-accordion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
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
} from "lucide-react";
import { getQuestionById, getTopicById } from "../../data";
import { Breadcrumbs } from "../../components/navigation/Breadcrumbs";
import { DifficultyPill } from "../../components/DifficultyPill";
import { useProgressStore } from "../../stores/progress";
import { cn } from "../../lib/utils";
import type { PlaygroundLanguage } from "../../types";

export function QuestionPage() {
  const { questionId } = useParams();
  const navigate = useNavigate();
  const question = questionId ? getQuestionById(questionId) : undefined;
  const topic = question ? getTopicById(question.topicId) : undefined;

  const toggleDone = useProgressStore((s) => s.toggleDone);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);
  const setLastVisited = useProgressStore((s) => s.setLastVisited);
  const isDone = useProgressStore((s) =>
    question ? !!s.done[question.id] : false,
  );
  const isBookmarked = useProgressStore((s) =>
    question ? !!s.bookmarked[question.id] : false,
  );

  const idx =
    topic && question
      ? topic.questions.findIndex((q) => q.id === question.id)
      : -1;
  const prevQ = topic && idx > 0 ? topic.questions[idx - 1] : undefined;
  const nextQ =
    topic && idx >= 0 && idx < topic.questions.length - 1
      ? topic.questions[idx + 1]
      : undefined;

  // Remember the last question opened so Topics can offer "continue".
  useEffect(() => {
    if (question && topic) {
      setLastVisited({
        questionId: question.id,
        topicId: topic.id,
        title: question.title,
      });
    }
  }, [question, topic, setLastVisited]);

  // [ and ] page through the topic's questions; ignored while typing or
  // when focus is inside the Sandpack editor (CodeMirror).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (
        el?.closest(
          'input, textarea, select, [contenteditable="true"], .cm-editor',
        )
      )
        return;
      if (e.key === "[" && prevQ) navigate(`/question/${prevQ.id}`);
      else if (e.key === "]" && nextQ) navigate(`/question/${nextQ.id}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prevQ, nextQ, navigate]);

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
      <Breadcrumbs
        items={[
          { label: topic.title, path: `/topic/${topic.id}` },
          { label: question.title },
        ]}
      />

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <DifficultyPill difficulty={question.difficulty} />
          <Meta icon={Clock} label={`${question.timeToComplete} min`} />
          <Meta icon={Star} label={`Frequency ${question.frequency}/5`} />
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleDone(question.id)}
              aria-pressed={isDone}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium transition-colors focus-ring",
                isDone
                  ? "border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))]"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground",
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isDone ? "Done" : "Mark done"}
            </button>
            <button
              type="button"
              onClick={() => toggleBookmark(question.id)}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
              title={isBookmarked ? "Remove bookmark" : "Bookmark"}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors focus-ring",
                isBookmarked
                  ? "border-[hsl(var(--primary)/0.4)] bg-primary-soft text-primary"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground",
              )}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                fill={isBookmarked ? "currentColor" : "none"}
              />
            </button>
          </div>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          {question.title}
        </h1>
        {question.tags && question.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {question.tags.map((tag) => (
              <span
                key={tag}
                className="font-mono text-[11px] text-[hsl(var(--subtle-foreground))]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_313px] gap-8">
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
                  <li
                    key={i}
                    className="flex gap-3 text-[14px] leading-[1.65] text-[hsl(var(--foreground))]"
                  >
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
              state={{
                fromTopicId: question.topicId,
                fromQuestionId: question.id,
              }}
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
                          "group w-full flex items-center justify-between gap-3 px-4 py-3 text-left",
                          "text-[13.5px] font-medium leading-snug",
                          "hover:text-[hsl(var(--primary))] transition-colors",
                        )}
                      >
                        <span>
                          <MarkdownText text={f.question} inline />
                        </span>
                        <ChevronDown
                          className={cn(
                            "shrink-0 w-4 h-4 text-[hsl(var(--subtle-foreground))]",
                            "transition-transform duration-200",
                            "group-data-[state=open]:rotate-180",
                            "group-data-[state=open]:text-[hsl(var(--primary))]",
                          )}
                        />
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
                      <div className="px-4 pb-4 pt-0 text-[13.5px] leading-[1.65] text-[hsl(var(--muted-foreground))]">
                        <MarkdownText text={f.answer} />
                      </div>
                    </Accordion.Content>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
            </div>
          )}
        </aside>
      </div>

      {(prevQ || nextQ) && (
        <nav
          aria-label="Question pagination"
          className="mt-12 grid grid-cols-1 gap-3 border-t border-border-soft pt-6 sm:grid-cols-2"
        >
          {prevQ ? (
            <Link
              to={`/question/${prevQ.id}`}
              className="group surface flex items-center gap-3 p-4 transition-colors hover:border-[hsl(var(--primary)/0.5)] focus-ring"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-[hsl(var(--subtle-foreground))] transition-transform group-hover:-translate-x-0.5" />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
                  Previous
                  <kbd className="kbd">[</kbd>
                </span>
                <span className="mt-0.5 block truncate text-[13px] font-medium text-[hsl(var(--foreground))]">
                  {prevQ.title}
                </span>
              </span>
            </Link>
          ) : (
            <span aria-hidden className="hidden sm:block" />
          )}
          {nextQ && (
            <Link
              to={`/question/${nextQ.id}`}
              className="group surface flex items-center gap-3 p-4 transition-colors hover:border-[hsl(var(--primary)/0.5)] focus-ring"
            >
              <span className="min-w-0 flex-1 text-right">
                <span className="flex items-center justify-end gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
                  <kbd className="kbd">]</kbd>
                  Next
                </span>
                <span className="mt-0.5 block truncate text-[13px] font-medium text-[hsl(var(--foreground))]">
                  {nextQ.title}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[hsl(var(--subtle-foreground))] transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </nav>
      )}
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
    <div className="group relative overflow-hidden rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--surface-muted)/0.6)]">
      <div className="flex items-center justify-between border-b border-[hsl(var(--border-soft))] px-3 py-1.5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[hsl(var(--subtle-foreground))]">
          Example
        </p>
        <CopyButton text={code} />
      </div>

      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-[hsl(var(--foreground))]">
        <code>{code}</code>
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
      aria-label={copied ? "Copied" : "Copy code"}
      title={copied ? "Copied" : "Copy code"}
      className={cn(
        "inline-flex items-center justify-center w-7 h-7 rounded-md cursor-pointer",
        "text-[hsl(var(--subtle-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--surface-muted))]",
        "transition-colors focus-ring",
        className,
      )}
    >
      {copied ? (
        <Check className="w-4 h-4 text-[hsl(var(--success))]" />
      ) : (
        <Copy className="w-3.5 h-3.5" />
      )}
    </button>
  );
}

interface PlaygroundEmbedProps {
  language: PlaygroundLanguage;
  files: Record<string, string>;
}

const TEMPLATE_BY_LANGUAGE: Record<
  PlaygroundLanguage,
  SandpackPredefinedTemplate
> = {
  react: "react",
  javascript: "vanilla",
  typescript: "vanilla-ts",
  html: "static",
  css: "static",
  none: "vanilla",
};

const terminalTheme: SandpackTheme = {
  colors: {
    surface1: "#0b0b12",
    surface2: "#13131c",
    surface3: "#1c1c27",
    clickable: "#7c7c8c",
    base: "#e5e5ed",
    disabled: "#4c4c5c",
    hover: "#ffffff",
    accent: "#a78bfa",
  },
  syntax: {
    plain: "#e5e5ed",
    comment: { color: "#6c6c7c", fontStyle: "italic" },
    keyword: "#c084fc",
    tag: "#f97316",
    punctuation: "#94a3b8",
    definition: "#60a5fa",
    property: "#facc15",
    static: "#34d399",
    string: "#86efac",
  },
  font: {
    body: '"Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
    size: "13px",
    lineHeight: "20px",
  },
};

function PlaygroundEmbed({ language, files }: PlaygroundEmbedProps) {
  const template = TEMPLATE_BY_LANGUAGE[language] ?? "vanilla";
  const isScriptOnly = language === "javascript" || language === "typescript";
  const isStatic = language === "html" || language === "css";

  const sandpackFiles = useMemo(() => {
    const out: Record<string, { code: string }> = {};
    for (const [path, code] of Object.entries(files)) {
      out[path] = { code };
    }
    return out;
  }, [files]);

  if (isScriptOnly) {
    return (
      <div className="playground-embed rounded-lg overflow-hidden border border-[hsl(230_25%_18%)] bg-[#0b0b12]">
        <SandpackProvider
          template={template}
          files={sandpackFiles}
          theme={terminalTheme}
          options={{ recompileMode: "immediate" }}
        >
          <ScriptToolbar />
          <SandpackLayout style={{ flexWrap: "nowrap" }}>
            <div className="playground-panel playground-editor">
              <SandpackCodeEditor
                showLineNumbers
                showTabs={Object.keys(files).length > 1}
                wrapContent
                style={{ height: "100%" }}
              />
            </div>
            <div
              className="playground-panel playground-output"
              style={{ position: "relative" }}
            >
              <SandpackPreview
                style={{
                  position: "absolute",
                  width: 1,
                  height: 1,
                  opacity: 0,
                  pointerEvents: "none",
                }}
                showOpenInCodeSandbox={false}
                showRefreshButton={false}
              />
              <TerminalConsole />
            </div>
          </SandpackLayout>
        </SandpackProvider>
      </div>
    );
  }

  // HTML / CSS: render in a local iframe via srcDoc so we never hit Sandpack's
  // hosted static-server (which has had outages). The Sandpack provider is
  // still used for the editor + file state, but the preview is ours.
  if (isStatic) {
    return (
      <div className="playground-embed rounded-lg overflow-hidden border border-[hsl(230_25%_18%)] bg-[#0b0b12]">
        <SandpackProvider
          template="static"
          files={sandpackFiles}
          theme={terminalTheme}
        >
          <StaticToolbar />
          <SandpackLayout style={{ flexWrap: "nowrap" }}>
            <div className="playground-panel playground-editor">
              <SandpackCodeEditor
                showLineNumbers
                showTabs={Object.keys(files).length > 1}
                wrapContent
                style={{ height: "100%" }}
              />
            </div>
            <LocalHtmlPreview />
          </SandpackLayout>
        </SandpackProvider>
      </div>
    );
  }

  return (
    <div className="playground-embed rounded-lg overflow-hidden border border-[hsl(var(--border))]">
      <Sandpack
        template={template}
        files={sandpackFiles}
        theme={terminalTheme}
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

// Reads /index.html from Sandpack file state and renders it directly in an
// iframe via srcDoc - no bundler, no external server, no CDN dependency.
function LocalHtmlPreview() {
  const { sandpack } = useSandpack();
  const html = sandpack.files["/index.html"]?.code ?? "";
  return (
    <iframe
      title="Preview"
      srcDoc={html}
      sandbox="allow-scripts"
      className="playground-panel playground-output"
      style={{
        height: 460,
        border: "none",
        backgroundColor: "white",
        borderLeft: "1px solid hsl(230 25% 18%)",
      }}
    />
  );
}

function StaticToolbar() {
  const { sandpack } = useSandpack();
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#13131c] border-b border-[hsl(230_25%_18%)]">
      <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-purple-200/70">
        Editor · Preview
      </span>
      <button
        type="button"
        onClick={() => sandpack.resetAllFiles()}
        className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-xs text-purple-200/70 hover:bg-white/5 hover:text-white transition-colors"
        title="Reset to initial code"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset
      </button>
    </div>
  );
}

function TerminalConsole() {
  return (
    <div className="terminal-console absolute inset-0 flex flex-col bg-[#0b0b12]">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[hsl(230_25%_18%)] bg-[#13131c]">
        <span className="w-2 h-2 rounded-full bg-emerald-400/80 shadow-[0_0_6px_rgba(74,222,128,0.6)]" />
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-purple-200/70">
          Output
        </span>
      </div>
      <div className="terminal-console-body flex-1 min-h-0">
        <SandpackConsole
          showHeader={false}
          standalone={false}
          resetOnPreviewRestart
          style={{ height: "100%", backgroundColor: "#0b0b12" }}
        />
      </div>
    </div>
  );
}

function ScriptToolbar() {
  const { sandpack } = useSandpack();
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#13131c] border-b border-[hsl(230_25%_18%)]">
      <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-purple-200/70">
        Editor · Terminal
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => sandpack.resetAllFiles()}
          className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-xs text-purple-200/70 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
          title="Reset to initial code"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <button
          type="button"
          onClick={() => sandpack.runSandpack()}
          className="inline-flex items-center gap-1 h-7 px-3 rounded-md bg-[hsl(var(--accent))] hover:opacity-90 text-white text-xs font-medium transition-opacity cursor-pointer"
          title="Run the current code"
        >
          <Play className="w-3.5 h-3.5" />
          Run
        </button>
      </div>
    </div>
  );
}

// Code-block rendering opt-in: a backticked segment is rendered as a block
// only when its source contains an explicit newline. Everything else (short
// references, `display: flex`, identifier names) renders as plain text with
// the backticks stripped - keeps the prose clean.
function MarkdownText({ text, inline }: { text: string; inline?: boolean }) {
  const parts = text.split("`");
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) {
          return <Fragment key={i}>{part}</Fragment>;
        }
        const isCodeBlock = !inline && part.includes("\n");
        if (isCodeBlock) {
          return (
            <pre
              key={i}
              className="my-2 rounded-lg bg-primary/10 border border-primary/20 p-3 overflow-x-auto"
            >
              <code className="text-primary font-mono text-[12px] leading-[1.55] whitespace-pre">
                {part}
              </code>
            </pre>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
