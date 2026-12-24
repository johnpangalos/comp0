import { Description, Label, TextField } from "@comp0/react";
import { DateField, TimeField } from "@comp0/react";

export function Example() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-6">
      <TextField as="div" className="flex flex-col gap-1.5">
        <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Departure date
        </Label>
        <DateField
          className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
          name="departure"
          min="2026-07-01"
          max="2026-08-31"
        />
        <Description className="text-sm text-zinc-600 dark:text-zinc-400">
          Trips run in July and August.
        </Description>
      </TextField>
      <TextField as="div" className="flex flex-col gap-1.5">
        <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Pickup time</Label>
        <TimeField
          className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
          name="pickup"
          step={900}
        />
        <Description className="text-sm text-zinc-600 dark:text-zinc-400">
          Pickups run every 15 minutes.
        </Description>
      </TextField>
    </div>
  );
}
