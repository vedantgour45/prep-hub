import { useRef } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDown,
  ArrowUpRight,
  Layers,
  MessageSquareText,
  Sparkles,
  Waypoints,
} from "lucide-react";
import { topics } from "../../data";
import { visualizers } from "../../data/visualizers";
import { interviewQuestions } from "../../data/interviewQuestions";
import { TopicCard } from "../../components/TopicCard";
import { TILT_TRANSFORM, tiltHandlers } from "../../lib/tilt";
import { cn } from "../../lib/utils";

const totalQuestions = topics.reduce((s, t) => s + t.questions.length, 0);

const STATS = [
  { value: `${topics.length}`, label: "topics" },
  { value: `${totalQuestions}`, label: "deep-dive questions" },
  { value: `${visualizers.length}`, label: "interactive visualizers" },
  { value: `${interviewQuestions.length}`, label: "mock-interview prompts" },
];

interface Step {
  step: string;
  to: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  cta: string;
}

const STEPS: Step[] = [
  {
    step: "01",
    to: "/topics",
    icon: Layers,
    title: "Learn it properly",
    desc: `Battle-tested answers to ${totalQuestions} questions across ${topics.length} topics - each with runnable playgrounds and the "why" interviewers probe for.`,
    cta: "Browse topics",
  },
  {
    step: "02",
    to: "/visualizer",
    icon: Waypoints,
    title: "See it click",
    desc: `${visualizers.length} interactive visualizers turn the event loop, React fiber, CSS layout and more into something you can step through and actually picture.`,
    cta: "Open visualizers",
  },
  {
    step: "03",
    to: "/interview",
    icon: MessageSquareText,
    title: "Rehearse out loud",
    desc: "Timed mock interviews shuffle real questions across your chosen topics - speak through them until walking into the room feels routine.",
    cta: "Start a mock",
  },
];

function PathCard({ step, to, icon: Icon, title, desc, cta }: Step) {
  return (
    <Link
      to={to}
      {...tiltHandlers()}
      style={{ transform: TILT_TRANSFORM }}
      className={cn(
        "group relative flex h-full min-h-[210px] flex-col overflow-hidden rounded-3xl p-7",
        "bg-[hsl(var(--surface)/var(--glass-fill))] backdrop-blur-xl",
        "border border-[hsl(var(--glass-edge))] [border-top-color:hsl(var(--glass-edge-strong))]",
        "shadow-[var(--shadow-glass)] transition-[transform,box-shadow,background-color] duration-200 ease-out",
        "hover:[--ty:-6px] hover:shadow-[var(--shadow-lg)] hover:bg-[hsl(var(--surface)/0.82)]",
        "focus-ring will-change-transform [transform-style:preserve-3d]",
      )}
    >
      {/* Cursor spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(380px circle at var(--mx,50%) var(--my,50%), hsl(var(--accent) / 0.12), transparent 60%)",
        }}
      />
      {/* Ghost step number */}
      <span className="pointer-events-none absolute -bottom-6 right-2 font-mono text-8xl font-black leading-none tabular-nums text-foreground/[0.05]">
        {step}
      </span>

      <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[hsl(var(--accent))] text-white shadow-sm">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="relative mt-5 text-lg font-bold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="relative mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
        {desc}
      </p>
      <span className="relative mt-auto inline-flex items-center gap-1 pt-5 text-[13px] font-semibold text-[hsl(var(--accent))]">
        {cta}
        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </Link>
  );
}

export function LandingPage() {
  const pathRef = useRef<HTMLDivElement>(null);
  const peekTopics = topics.slice(0, 6);

  return (
    <div className="relative flex min-h-[calc(100vh-60px)] flex-col">
      <main className="relative z-10 w-full flex-1 px-4 pt-16 sm:px-8 sm:pt-24 lg:px-12 flex flex-col gap-24 sm:gap-32">
        {/* ── Hero ── */}
        <section className="flex flex-col items-center text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--glass-edge))] bg-surface/50 px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
            <span>Frontend interview prep, leveled up</span>
          </div>

          <h1 className="max-w-4xl text-5xl font-bold leading-[1.04] tracking-tight text-foreground sm:text-6xl md:text-7xl">
            Get interview-ready,
            <br className="hidden sm:block" />{" "}
            <span className="text-[hsl(var(--accent))]">
              one concept at a time.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
            Understand the why behind the web, watch it come alive, then
            rehearse out loud - so you grow as an engineer and walk into the
            interview already sure of yourself.
          </p>

          <button
            type="button"
            onClick={() =>
              pathRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
            }
            className={cn(
              "group mt-10 inline-flex h-12 items-center gap-2 rounded-full px-8 text-[15px] font-semibold transition-all focus-ring",
              "bg-[hsl(var(--accent))] text-white shadow-lg hover:shadow-xl hover:brightness-110",
            )}
          >
            Start preparing
            <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
          </button>

          {/* Stat band - not links, just signal of depth */}
          <dl className="mt-14 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="flex flex-col rounded-2xl border border-[hsl(var(--glass-edge))] bg-[hsl(var(--surface)/var(--glass-fill))] px-4 py-4 backdrop-blur-xl shadow-[var(--shadow-glass)]"
              >
                <dt className="order-last mt-1 text-[11px] leading-tight text-muted-foreground">
                  {s.label}
                </dt>
                <dd className="m-0 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ── The path ── */}
        <section ref={pathRef} className="flex flex-col gap-8">
          <div className="text-center">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              How it works
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Three steps from shaky to sharp.
            </h2>
          </div>
          <ol className="grid grid-cols-1 gap-5 md:grid-cols-3 list-none p-0 m-0">
            {STEPS.map((s) => (
              <li key={s.step}>
                <PathCard {...s} />
              </li>
            ))}
          </ol>
        </section>

        {/* ── Curriculum peek (individual topic routes - no /topics repeat) ── */}
        <section className="flex flex-col gap-6">
          <div className="text-center">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              A taste of the curriculum
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Everything under React's surface.
            </h2>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 list-none p-0 m-0">
            {peekTopics.map((topic) => (
              <li key={topic.id}>
                <Link
                  to={`/topic/${topic.id}`}
                  className="group block h-full focus-ring rounded-2xl"
                >
                  <TopicCard
                    title={topic.title}
                    description={topic.description}
                    count={`${topic.questions.length}q`}
                    meta={`${topic.questions.length} questions`}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* ── Closing band (motivational, no link - every route is already
            linked exactly once above) ── */}
      <footer className="relative left-1/2 z-10 mt-24 w-screen -translate-x-1/2 overflow-hidden border-t border-[hsl(var(--glass-edge))] bg-[hsl(var(--surface)/0.4)] px-6 py-20 text-center backdrop-blur-xl">
        <div
          aria-hidden
          className="absolute inset-0 z-0 bg-gradient-to-b from-transparent to-[hsl(var(--accent)/0.06)] dark:to-[hsl(var(--accent)/0.12)]"
        />
        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            From "I think I know this" to "I've got this."
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Pick a step above and start building the confidence that shows up on
            interview day.
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Built by{" "}
            <a
              href="https://portfolio-vedant-gour.netlify.app
"
              target="_blank"
            >
              <span className="underline">
                Vedant Gour
              </span>
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
