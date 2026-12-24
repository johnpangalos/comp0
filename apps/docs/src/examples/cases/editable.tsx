import { Editable, EditableInput, EditableView } from "@comp0/react";
import { PencilIcon } from "@heroicons/react/16/solid";
import { useState } from "react";

export function Example() {
  const [title, setTitle] = useState("Untitled document");

  return (
    <Editable as="div" className="w-full max-w-xs" value={title} onChange={setTitle}>
      <EditableView className="group flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-base font-medium text-zinc-900 outline-zinc-500 hover:bg-zinc-100 focus-visible:outline-2 data-empty:font-normal data-empty:text-zinc-400 sm:py-2 sm:text-sm dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800">
        <span className="truncate">{title || "Untitled document"}</span>
        <span className="sr-only">, edit title</span>
        <PencilIcon
          className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300"
          aria-hidden="true"
        />
      </EditableView>
      <EditableInput
        aria-label="Document title"
        name="title"
        className="w-full rounded-lg border border-zinc-950/10 bg-white px-3 py-2.5 text-base font-medium text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
      />
    </Editable>
  );
}
