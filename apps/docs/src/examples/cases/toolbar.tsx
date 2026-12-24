import { ToggleButton, ToggleButtonGroup } from "@comp0/react";
import { Toolbar } from "@comp0/react";
import { BoldIcon, ItalicIcon, UnderlineIcon } from "@heroicons/react/16/solid";

export function Example() {
  return (
    <Toolbar
      aria-label="Text formatting"
      className="flex flex-wrap items-center justify-center gap-1 sm:gap-2 rounded-lg border border-zinc-950/10 p-1.5 dark:border-white/10"
    >
      <ToggleButtonGroup
        type="multiple"
        defaultValue={["bold"]}
        aria-label="Text style"
        className="flex gap-1"
      >
        <ToggleButton
          value="bold"
          aria-label="Bold"
          className="rounded-md px-3 py-2.5 not-data-selected:hover:bg-zinc-50 dark:not-data-selected:hover:bg-zinc-900 text-zinc-950 data-selected:bg-zinc-800 data-selected:text-white sm:py-2 dark:text-zinc-50 dark:data-selected:bg-zinc-200 dark:data-selected:text-zinc-950"
        >
          <BoldIcon className="size-4" aria-hidden="true" />
        </ToggleButton>
        <ToggleButton
          value="italic"
          aria-label="Italic"
          className="rounded-md px-3 py-2.5 not-data-selected:hover:bg-zinc-50 dark:not-data-selected:hover:bg-zinc-900 text-zinc-950 data-selected:bg-zinc-800 data-selected:text-white sm:py-2 dark:text-zinc-50 dark:data-selected:bg-zinc-200 dark:data-selected:text-zinc-950"
        >
          <ItalicIcon className="size-4" aria-hidden="true" />
        </ToggleButton>
        <ToggleButton
          value="underline"
          aria-label="Underline"
          className="rounded-md px-3 py-2.5 not-data-selected:hover:bg-zinc-50 dark:not-data-selected:hover:bg-zinc-900 text-zinc-950 data-selected:bg-zinc-800 data-selected:text-white sm:py-2 dark:text-zinc-50 dark:data-selected:bg-zinc-200 dark:data-selected:text-zinc-950"
        >
          <UnderlineIcon className="size-4" aria-hidden="true" />
        </ToggleButton>
      </ToggleButtonGroup>
      <span
        aria-hidden="true"
        className="hidden sm:block h-6 w-px bg-zinc-950/10 dark:bg-white/10"
      />
      <ToggleButtonGroup
        type="single"
        defaultValue="left"
        aria-label="Alignment"
        className="flex gap-1"
      >
        <ToggleButton
          value="left"
          className="rounded-md px-3 py-2.5 not-data-selected:hover:bg-zinc-50 dark:not-data-selected:hover:bg-zinc-900 text-base text-zinc-950 data-selected:bg-zinc-800 data-selected:text-white sm:py-2 sm:text-sm dark:text-zinc-50 dark:data-selected:bg-zinc-200 dark:data-selected:text-zinc-950"
        >
          Left
        </ToggleButton>
        <ToggleButton
          value="center"
          className="rounded-md px-3 py-2.5 not-data-selected:hover:bg-zinc-50 dark:not-data-selected:hover:bg-zinc-900 text-base text-zinc-950 data-selected:bg-zinc-800 data-selected:text-white sm:py-2 sm:text-sm dark:text-zinc-50 dark:data-selected:bg-zinc-200 dark:data-selected:text-zinc-950"
        >
          Center
        </ToggleButton>
        <ToggleButton
          value="right"
          className="rounded-md px-3 py-2.5 not-data-selected:hover:bg-zinc-50 dark:not-data-selected:hover:bg-zinc-900 text-base text-zinc-950 data-selected:bg-zinc-800 data-selected:text-white sm:py-2 sm:text-sm dark:text-zinc-50 dark:data-selected:bg-zinc-200 dark:data-selected:text-zinc-950"
        >
          Right
        </ToggleButton>
      </ToggleButtonGroup>
    </Toolbar>
  );
}
