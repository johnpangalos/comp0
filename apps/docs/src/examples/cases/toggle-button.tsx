import { ToggleButton, ToggleButtonGroup } from "@comp0/react";

export function Example() {
  return (
    <ToggleButtonGroup
      type="multiple"
      defaultValue={["bold"]}
      aria-label="Text style"
      className="inline-flex divide-x divide-zinc-950/10 overflow-hidden rounded-lg border border-zinc-950/10 shadow-xs [&>button]:px-3 [&>button:not([data-selected])]:hover:bg-zinc-50 dark:[&>button:not([data-selected])]:hover:bg-zinc-900 [&>button]:focus-visible:-outline-offset-2 [&>button]:py-2.5 [&>button]:text-base [&>button]:text-zinc-950 [&>button]:outline-zinc-900 [&>button]:focus-visible:outline-2 [&>button[data-selected]]:bg-zinc-800 [&>button[data-selected]]:text-white [&>button[data-selected]]:outline-white sm:[&>button]:py-2 sm:[&>button]:text-sm dark:divide-white/10 dark:border-white/10 dark:[&>button]:text-zinc-50 dark:[&>button]:outline-zinc-100 dark:[&>button[data-selected]]:bg-zinc-200 dark:[&>button[data-selected]]:text-zinc-950 dark:[&>button[data-selected]]:outline-zinc-950"
    >
      <ToggleButton className="font-bold" value="bold">
        Bold
      </ToggleButton>
      <ToggleButton className="italic" value="italic">
        Italic
      </ToggleButton>
      <ToggleButton className="underline underline-offset-2" value="underline">
        Underline
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
