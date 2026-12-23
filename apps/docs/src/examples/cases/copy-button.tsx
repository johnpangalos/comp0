import { CheckIcon, ClipboardDocumentIcon, XMarkIcon } from "@heroicons/react/16/solid";
import { CopyButton } from "@comp0/react";

const command = "pnpm add @comp0/react";

export function Example() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-3 rounded-xl bg-zinc-950 py-2 pr-2 pl-4 dark:ring-1 dark:ring-white/15">
      <code className="min-w-0 text-sm wrap-anywhere text-zinc-100">
        <span aria-hidden="true" className="text-zinc-500 select-none">
          ${" "}
        </span>
        {command}
      </code>
      <CopyButton
        value={command}
        aria-label="Copy install command"
        className="group grid size-9 shrink-0 place-items-center rounded-lg text-zinc-300 outline-white hover:bg-white/15 hover:text-white focus-visible:outline-2"
      >
        <ClipboardDocumentIcon className="size-4 group-data-copied:hidden group-data-failed:hidden" />
        <CheckIcon className="hidden size-4 text-emerald-400 group-data-copied:block" />
        <XMarkIcon className="hidden size-4 text-red-400 group-data-failed:block" />
      </CopyButton>
    </div>
  );
}
