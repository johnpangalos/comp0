import { Switch } from "@comp0/react";

export function Example() {
  return (
    <Switch
      className="group flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium"
      defaultChecked
      name="alerts"
    >
      <span className="h-6 w-11 shrink-0 rounded-full bg-zinc-500 p-0.5 ring-2 ring-transparent transition-colors duration-150 ease-out group-data-focus-visible:ring-zinc-900 group-data-checked:bg-zinc-900 motion-reduce:transition-none sm:h-5 sm:w-9 dark:bg-zinc-500 dark:group-data-focus-visible:ring-zinc-100 dark:group-data-checked:bg-zinc-100">
        <span className="block size-5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out group-data-checked:translate-x-5 motion-reduce:transition-none sm:size-4 sm:group-data-checked:translate-x-4 dark:group-data-checked:bg-zinc-900" />
      </span>
      Enable alerts
    </Switch>
  );
}
