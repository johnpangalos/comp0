import { Radio, RadioGroup } from "@comp0/react";

export function Example() {
  return (
    <RadioGroup
      className="flex flex-col gap-2 sm:flex-row sm:gap-4"
      defaultValue="standard"
      name="shipping"
      aria-label="Shipping method"
    >
      <Radio
        value="standard"
        className="group flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium"
      >
        <span className="grid size-5 shrink-0 place-items-center rounded-full border border-zinc-500 bg-white ring-2 ring-transparent group-data-focus-visible:ring-zinc-900 group-data-checked:border-zinc-900 sm:size-4 dark:border-zinc-500 dark:bg-zinc-900 dark:group-data-focus-visible:ring-zinc-100 dark:group-data-checked:border-zinc-100">
          <span className="size-2 rounded-full bg-zinc-900 opacity-0 group-data-checked:opacity-100 dark:bg-zinc-100" />
        </span>
        Standard
      </Radio>
      <Radio
        value="express"
        className="group flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium"
      >
        <span className="grid size-5 shrink-0 place-items-center rounded-full border border-zinc-500 bg-white ring-2 ring-transparent group-data-focus-visible:ring-zinc-900 group-data-checked:border-zinc-900 sm:size-4 dark:border-zinc-500 dark:bg-zinc-900 dark:group-data-focus-visible:ring-zinc-100 dark:group-data-checked:border-zinc-100">
          <span className="size-2 rounded-full bg-zinc-900 opacity-0 group-data-checked:opacity-100 dark:bg-zinc-100" />
        </span>
        Express
      </Radio>
    </RadioGroup>
  );
}
