import { useCallback, useMemo, useState } from "react";
import { VisualizerShell } from "../../components/layouts/VisualizerShell";
import {
  Caption,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
} from "./_shared";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

type FiberStatus = "idle" | "work" | "committed" | "paused";
interface FiberNode {
  id: string;
  label: string;
  depth: number;
  status: FiberStatus;
}
interface Frame {
  phase: "render" | "commit" | "paused";
  fibers: FiberNode[];
  caption: string;
  /** Did the engine yield to the browser this step? */
  yielded?: boolean;
}

const TREE: Omit<FiberNode, "status">[] = [
  { id: "app", label: "<App>", depth: 0 },
  { id: "header", label: "<Header>", depth: 1 },
  { id: "main", label: "<Main>", depth: 1 },
  { id: "list", label: "<List>", depth: 2 },
  { id: "item-1", label: "<Item id=1>", depth: 3 },
  { id: "item-2", label: "<Item id=2>", depth: 3 },
  { id: "item-3", label: "<Item id=3>", depth: 3 },
  { id: "footer", label: "<Footer>", depth: 1 },
];

function withStatuses(ids: Record<string, FiberStatus>): FiberNode[] {
  return TREE.map((n) => ({ ...n, status: ids[n.id] ?? "idle" }));
}

function buildTimeline(): Frame[] {
  return [
    {
      phase: "render",
      fibers: withStatuses({}),
      caption:
        "A state change schedules work. React begins the render phase by walking the Fiber tree from the root.",
    },
    {
      phase: "render",
      fibers: withStatuses({ app: "work" }),
      caption:
        "Process <App>. Each fiber is a unit of work - React can pause between them.",
    },
    {
      phase: "render",
      fibers: withStatuses({ app: "committed", header: "work" }),
      caption:
        "Walk into <Header>. Sibling pointers + return pointers form a linked list - easy to resume.",
    },
    {
      phase: "paused",
      fibers: withStatuses({
        app: "committed",
        header: "committed",
        main: "paused",
      }),
      yielded: true,
      caption:
        "Browser signals an input event. React yields the main thread - Fiber pauses mid-tree.",
    },
    {
      phase: "render",
      fibers: withStatuses({
        app: "committed",
        header: "committed",
        main: "work",
      }),
      caption:
        "After the browser handles input, React resumes from <Main>. No work is lost.",
    },
    {
      phase: "render",
      fibers: withStatuses({
        app: "committed",
        header: "committed",
        main: "committed",
        list: "work",
      }),
      caption: "Process <List>. Each child is its own fiber.",
    },
    {
      phase: "render",
      fibers: withStatuses({
        app: "committed",
        header: "committed",
        main: "committed",
        list: "committed",
        "item-1": "work",
      }),
      caption:
        "Children of <List>. Items get their own fibers - React diffs each by key.",
    },
    {
      phase: "render",
      fibers: withStatuses({
        app: "committed",
        header: "committed",
        main: "committed",
        list: "committed",
        "item-1": "committed",
        "item-2": "committed",
        "item-3": "committed",
        footer: "work",
      }),
      caption:
        "Finish list items, walk back up via return pointer, then into <Footer>.",
    },
    {
      phase: "commit",
      fibers: withStatuses({
        app: "committed",
        header: "committed",
        main: "committed",
        list: "committed",
        "item-1": "committed",
        "item-2": "committed",
        "item-3": "committed",
        footer: "committed",
      }),
      caption:
        "Render phase complete. Commit phase runs synchronously - apply all DOM mutations in one pass.",
    },
  ];
}

export function FiberVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => {
    setStep(0);
    setPlaying(false);
  }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  return (
    <VisualizerShell
      title="React Fiber"
      subtitle="React 16+'s reconciler. Work is split into pause-able units so the browser stays responsive."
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
        <div className="lg:col-span-7">
          <Panel title={`Fiber tree - ${frame.phase} phase`}>
            <div className="p-4 space-y-1.5">
              {frame.fibers.map((f) => (
                <motion.div
                  key={f.id}
                  animate={{ scale: f.status === "work" ? 1.02 : 1 }}
                  style={{ paddingLeft: 12 + f.depth * 24 }}
                  className={cn(
                    "flex items-center gap-2 py-2 px-3 rounded-md border font-mono text-[13px] transition-colors",
                    f.status === "idle" &&
                      "border-[hsl(var(--border-soft))] bg-[hsl(var(--surface))] opacity-60",
                    f.status === "work" &&
                      "border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]",
                    f.status === "committed" &&
                      "border-[hsl(var(--success)/0.35)] bg-[hsl(var(--success)/0.1)]",
                    f.status === "paused" && "border-[hsl(var(--warning)/0.35)] bg-[hsl(var(--warning)/0.1)]",
                  )}
                >
                  <span>{f.label}</span>
                  <span className="ml-auto text-[10px] uppercase tracking-wider">
                    {f.status === "work" && "in progress"}
                    {f.status === "committed" && "✓ committed"}
                    {f.status === "paused" && "⏸ paused"}
                  </span>
                </motion.div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <Panel title="Phases">
            <div className="p-4 space-y-2 text-[13px]">
              <PhaseRow
                active={frame.phase === "render"}
                label="Render"
                desc="Async, interruptible. Build the work-in-progress tree."
              />
              <PhaseRow
                active={frame.phase === "paused"}
                label="Paused"
                desc="Yielded to the browser. Will resume."
              />
              <PhaseRow
                active={frame.phase === "commit"}
                label="Commit"
                desc="Synchronous. Apply all DOM mutations in one pass."
              />
            </div>
          </Panel>
          {frame.yielded && (
            <div className="surface-soft p-3 text-[13px] text-[hsl(var(--warning))] bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.35)]">
              Browser asked for the main thread. Fiber yielded mid-tree - that's
              the killer feature.
            </div>
          )}
          <Caption step={step} text={frame.caption} />
          <InterviewAnswer text="React Fiber is a complete rewrite of React's reconciliation algorithm, introduced in React 16. It improves the rendering process by breaking down rendering work into smaller units, allowing React to pause and resume work, which makes the UI more responsive. This approach enables features like time slicing and suspense, which were not possible with the previous stack-based algorithm." />
        </div>
      </div>
    </VisualizerShell>
  );
}

function PhaseRow({
  active,
  label,
  desc,
}: {
  active: boolean;
  label: string;
  desc: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 p-2 rounded-md",
        active ? "bg-[hsl(var(--primary-soft))]" : "",
      )}
    >
      <span
        className={cn(
          "w-2 h-2 rounded-full mt-1.5",
          active ? "bg-[hsl(var(--primary))]" : "bg-[hsl(var(--border))]",
        )}
      />
      <div>
        <p
          className={cn("font-medium", active && "text-[hsl(var(--primary))]")}
        >
          {label}
        </p>
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
          {desc}
        </p>
      </div>
    </div>
  );
}
