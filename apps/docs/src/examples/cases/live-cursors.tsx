import { useEffect, useState } from "react";
import { CursorArrowRaysIcon } from "@heroicons/react/16/solid";
import {
  LiveCursor,
  LiveCursors,
  LiveCursorsFollow,
  LiveCursorsText,
  LiveSelection,
} from "@comp0/react";

const text =
  "We sailed from the harbour at six, just as the wind turned west. By the time the lighthouse came on, the whole bay was the colour of copper.";
const selected = "the lighthouse came on";
const start = text.indexOf(selected);
const anchor = {
  start,
  end: start + selected.length,
  exact: selected,
  prefix: text.slice(start - 16, start),
  suffix: text.slice(start + selected.length, start + selected.length + 16),
};

// A recorded path stands in for a connection to another person.
const path = [
  { x: 0.2, y: 0.55 },
  { x: 0.42, y: 0.3 },
  { x: 0.6, y: 0.62 },
  { x: 0.35, y: 0.7 },
];

function JonsCursor() {
  const [step, setStep] = useState(0);

  // The recording ends after a few seconds, so the movement never needs a pause button.
  useEffect(() => {
    if (step === path.length - 1) return;
    const timer = setTimeout(() => setStep(step + 1), 1200);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <LiveCursor
      value="jon"
      {...path[step]!}
      className="absolute top-(--comp0-live-cursor-y) left-(--comp0-live-cursor-x) flex items-center gap-1 rounded-full rounded-tl-none bg-violet-700 px-2 py-1 text-xs font-medium text-white shadow-md motion-safe:transition-[left,top] motion-safe:duration-1000"
    >
      <CursorArrowRaysIcon className="size-3.5" />
      Jon
    </LiveCursor>
  );
}

export function Example() {
  return (
    <LiveCursors
      aria-label="Shared page"
      className="relative grid w-full max-w-md gap-4 rounded-2xl border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900 p-5 outline-zinc-500 focus-visible:outline-2"
    >
      <style>{`::highlight(example-maya) { background-color: #99f6e4; color: #042f2e; }
@media (forced-colors: active) { ::highlight(example-maya) { background-color: Highlight; color: HighlightText; } }`}</style>
      <LiveCursorsText className="text-base/8 text-zinc-800 outline-zinc-500 focus-visible:outline-2 dark:text-zinc-200">
        {text}
      </LiveCursorsText>
      <LiveSelection value="maya" anchor={anchor} highlight="example-maya" />
      {/* A highlight is only color: say who selected what, next to the text. */}
      <p id="maya-selection" className="text-sm text-zinc-600 dark:text-zinc-400">
        Maya selected “{anchor.exact}”
      </p>
      <JonsCursor />
      <div className="flex flex-wrap gap-2">
        <LiveCursorsFollow
          value="maya"
          aria-describedby="maya-selection"
          className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800"
        >
          Go to Maya
        </LiveCursorsFollow>
        <LiveCursorsFollow
          value="jon"
          className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800"
        >
          Go to Jon
        </LiveCursorsFollow>
      </div>
    </LiveCursors>
  );
}
