import { Checkbox, Fieldset, Legend } from "@comp0/react";
import { CheckIcon } from "@heroicons/react/16/solid";

export function Example() {
  return (
    <Fieldset className="flex w-full max-w-xs flex-col gap-2 rounded-lg border border-zinc-950/10 p-3 dark:border-white/10">
      <Legend className="px-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
        Delivery
      </Legend>
      <Checkbox
        className="group flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium"
        defaultChecked
        name="leave-at-door"
      >
        <span className="grid size-4 shrink-0 place-items-center rounded-sm border border-zinc-500 bg-white shadow-xs group-data-focus-visible:ring-3 group-data-focus-visible:ring-zinc-400/50 group-data-checked:border-zinc-900 group-data-checked:bg-zinc-900 dark:border-zinc-500 dark:bg-zinc-900 dark:group-data-checked:border-zinc-50 dark:group-data-checked:bg-zinc-50">
          <CheckIcon
            aria-hidden="true"
            className="size-3.5 text-white invisible group-data-checked:visible dark:text-zinc-950"
          />
        </span>
        Leave at the door
      </Checkbox>
    </Fieldset>
  );
}
