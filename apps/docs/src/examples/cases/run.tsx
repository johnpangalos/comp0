import { useEffect, useState } from "react";
import { CheckIcon, EllipsisHorizontalIcon } from "@heroicons/react/16/solid";
import { Run, RunList, RunStep, RunSummary } from "@comp0/react";

const steps = [
  "Read the open issues",
  "Write the fix",
  "Run the tests",
  "Check the docs",
  "Open a pull request",
];

const words = { complete: "done", running: "in progress", pending: "waiting" };

function statusOf(index: number, done: number) {
  if (index < done) return "complete";
  return index === done ? "running" : "pending";
}

export function Example() {
  const [done, setDone] = useState(1);
  const finished = done === steps.length;

  useEffect(() => {
    if (finished) return;
    const timer = setTimeout(() => setDone((count) => count + 1), 2500);
    return () => clearTimeout(timer);
  }, [finished, done]);

  let summary = `${done} of ${steps.length} done. Now: ${steps[done]?.toLowerCase()}.`;
  if (finished) summary = "All steps done.";

  return (
    <div className="grid w-full max-w-sm gap-3">
      <Run
        aria-label="Fix the export button"
        status={finished ? "complete" : "running"}
        className="grid gap-3 rounded-2xl border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900 p-4"
      >
        <p className="font-semibold text-zinc-950 dark:text-white">Fix the export button</p>
        <RunSummary className="text-sm text-zinc-600 dark:text-zinc-400">{summary}</RunSummary>
        <RunList className="grid gap-2.5">
          {steps.map((step, index) => {
            const status = statusOf(index, done);
            return (
              <RunStep
                key={step}
                status={status}
                className="group flex items-center gap-2.5 text-sm text-zinc-600 data-[status=running]:font-medium data-[status=running]:text-zinc-950 dark:text-zinc-400 dark:data-[status=running]:text-white"
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full border border-zinc-950/20 group-data-[status=complete]:border-transparent group-data-[status=complete]:bg-teal-700 group-data-[status=complete]:text-white group-data-[status=running]:border-teal-700 dark:border-white/25 dark:group-data-[status=running]:border-teal-400">
                  {status === "complete" && <CheckIcon className="size-3.5" />}
                  {status === "running" && (
                    <EllipsisHorizontalIcon className="size-3.5 motion-safe:animate-pulse" />
                  )}
                </span>
                {step}
                <span className="sr-only">, {words[status]}</span>
              </RunStep>
            );
          })}
        </RunList>
      </Run>
      <button
        type="button"
        onClick={() => setDone(0)}
        className="justify-self-start rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800"
      >
        Run again
      </button>
    </div>
  );
}
