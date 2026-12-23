import { useEffect, useState } from "react";
import {
  ToolCall,
  ToolCallApprove,
  ToolCallDecision,
  ToolCallDeny,
  ToolCallInput,
  ToolCallOutput,
  ToolCallState,
  ToolCallTitle,
  type ToolCallStatus,
} from "@comp0/react";

const labels: Record<ToolCallStatus, string> = {
  streaming: "Preparing",
  approval: "Needs your approval",
  running: "Booking",
  complete: "Booked",
  error: "Failed",
  denied: "Denied",
};

export function Example() {
  const [status, setStatus] = useState<ToolCallStatus>("approval");

  useEffect(() => {
    if (status !== "running") return;
    const timer = setTimeout(() => setStatus("complete"), 1500);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <div className="grid w-full max-w-md gap-3">
      <ToolCall
        status={status}
        onApprove={() => setStatus("running")}
        onDeny={() => setStatus("denied")}
        className="grid gap-3 rounded-2xl border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900 p-4 outline-zinc-500 focus-visible:outline-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToolCallTitle className="font-semibold text-zinc-950 dark:text-white">
            Book two ferry tickets
          </ToolCallTitle>
          <ToolCallState className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-800 data-[status=approval]:bg-amber-100 data-[status=approval]:text-amber-900 data-[status=complete]:bg-emerald-100 data-[status=complete]:text-emerald-900 dark:bg-zinc-800 dark:text-zinc-200 dark:data-[status=approval]:bg-amber-900 dark:data-[status=approval]:text-amber-100 dark:data-[status=complete]:bg-emerald-900 dark:data-[status=complete]:text-emerald-100">
            {labels[status]}
          </ToolCallState>
        </div>
        <ToolCallInput
          as="dl"
          className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-zinc-700 dark:text-zinc-300"
        >
          <dt className="text-zinc-500 dark:text-zinc-400">Sailing</dt>
          <dd>Saturday, 12:00 to Lisbon</dd>
          <dt className="text-zinc-500 dark:text-zinc-400">Price</dt>
          <dd>48 EUR, card ending 4242</dd>
        </ToolCallInput>
        <ToolCallDecision className="flex flex-wrap justify-end gap-2">
          <ToolCallDeny className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800">
            Deny
          </ToolCallDeny>
          <ToolCallApprove className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white shadow-xs outline-offset-2 outline-zinc-500 hover:bg-zinc-800 focus-visible:outline-2 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200">
            Approve
          </ToolCallApprove>
        </ToolCallDecision>
        <ToolCallOutput className="border-t border-zinc-950/10 pt-3 text-sm text-zinc-700 dark:border-white/10 dark:text-zinc-300">
          {status === "complete"
            ? "Two seats held under reference HX42."
            : "Contacting the ferry line…"}
        </ToolCallOutput>
      </ToolCall>
      <button
        type="button"
        onClick={() => setStatus("approval")}
        className="justify-self-start rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800"
      >
        Ask again
      </button>
    </div>
  );
}
