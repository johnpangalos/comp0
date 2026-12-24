import { useState } from "react";
import { FileTrigger, Status } from "@comp0/react";

export function Example() {
  const [name, setName] = useState("No file selected");

  return (
    <div className="flex flex-col gap-2">
      <FileTrigger
        className="inline-flex w-fit cursor-pointer rounded-lg border border-dashed border-zinc-950/20 px-3 py-2.5 text-sm text-zinc-800 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-zinc-500 sm:py-2 dark:border-white/20 dark:text-zinc-100 dark:has-focus-visible:outline-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs"
        name="example-file"
        aria-label="Choose a file"
        onChange={(event) => setName(event.currentTarget.files?.[0]?.name ?? "No file selected")}
      >
        Choose a file
      </FileTrigger>
      <Status as="p" className="text-base text-zinc-600 sm:text-sm dark:text-zinc-400">
        {name}
      </Status>
    </div>
  );
}
