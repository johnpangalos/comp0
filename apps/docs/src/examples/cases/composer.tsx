import { useState } from "react";
import { ArrowUpIcon, StopIcon } from "@heroicons/react/16/solid";
import { Composer, ComposerInput, ComposerSend, ComposerStop, Status } from "@comp0/react";

export function Example() {
  const [sent, setSent] = useState("");
  const [generating, setGenerating] = useState(false);
  let status = "Press Enter to send, or Shift and Enter for a new line.";
  if (sent) status = `You sent “${sent}”.`;
  if (generating) status = "Writing a reply.";

  return (
    <div className="grid w-full max-w-lg gap-2">
      <Composer
        generating={generating}
        onSend={(text) => {
          setSent(text);
          setGenerating(true);
        }}
        onStop={() => setGenerating(false)}
        className="flex items-end gap-2 rounded-3xl border border-zinc-500 bg-white p-2 shadow-sm focus-within:border-teal-600 focus-within:ring-3 focus-within:ring-teal-600/20 dark:border-zinc-500 dark:bg-zinc-800 dark:focus-within:border-teal-400"
      >
        <ComposerInput
          aria-label="Message"
          placeholder="Ask about your trip"
          className="max-h-40 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-3 py-2 text-base text-zinc-950 outline-none field-sizing-content placeholder:text-zinc-500 dark:text-white dark:placeholder:text-zinc-400"
        />
        {!generating && (
          <ComposerSend
            aria-label="Send"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 outline-offset-2 outline-zinc-500 focus-visible:outline-2 disabled:bg-zinc-200 disabled:text-zinc-500 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400 font-medium shadow-xs"
          >
            <ArrowUpIcon className="size-5" />
          </ComposerSend>
        )}
        <ComposerStop
          aria-label="Stop"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-950 text-white outline-offset-2 outline-zinc-500 focus-visible:outline-2 dark:bg-white dark:text-zinc-950"
        >
          <StopIcon className="size-5" />
        </ComposerStop>
      </Composer>
      <Status className="px-5 text-sm text-zinc-600 dark:text-zinc-400">{status}</Status>
    </div>
  );
}
