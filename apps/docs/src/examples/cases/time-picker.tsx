import { useState } from "react";
import {
  Label,
  ListBox,
  ListBoxOption,
  Popover,
  PopoverContent,
  PopoverTrigger,
  TimeField,
} from "@comp0/react";
import { CheckIcon, ClockIcon } from "@heroicons/react/16/solid";

const times = [
  ["09:00", "9:00 AM"],
  ["09:30", "9:30 AM"],
  ["10:00", "10:00 AM"],
  ["10:30", "10:30 AM"],
  ["11:00", "11:00 AM"],
] as const;

export function Example() {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("09:00");

  return (
    <div className="flex w-full max-w-xs flex-col gap-1.5">
      <Label
        className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
        htmlFor="meeting-time"
      >
        Meeting time
      </Label>
      <div className="flex gap-1.5">
        <div className="w-full overflow-hidden rounded-lg border border-zinc-500 bg-white outline-zinc-900 focus-within:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:outline-zinc-100">
          <TimeField
            id="meeting-time"
            name="meetingTime"
            value={time}
            onChange={(event) => setTime(event.currentTarget.value)}
            className="w-[calc(100%+2.5rem)] border-0 bg-transparent px-3 py-2.5 text-base text-zinc-950 outline-none sm:py-2 sm:text-sm dark:text-zinc-50 [&::-webkit-calendar-picker-indicator]:hidden"
          />
        </div>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            aria-label="Choose time"
            className="rounded-lg border border-zinc-950/10 bg-white px-3 text-zinc-700 outline-zinc-900 focus-visible:outline-2 data-open:bg-zinc-100 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:outline-zinc-100 dark:data-open:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs"
          >
            <ClockIcon className="size-4" aria-hidden="true" />
          </PopoverTrigger>
          <PopoverContent
            aria-label="Available times"
            placement="bottom end"
            offset={4}
            className="w-40 rounded-lg border-0 bg-white p-1 opacity-100 shadow-lg ring-1 ring-zinc-950/10 transition-[opacity,translate] duration-150 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
          >
            <ListBox
              aria-label="Available times"
              className="grid gap-1"
              value={time}
              onChange={(nextTime) => {
                setTime(nextTime);
                setOpen(false);
              }}
            >
              {times.map(([value, label]) => (
                <ListBoxOption
                  key={value}
                  value={value}
                  className="group flex items-center justify-between cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 data-selected:bg-zinc-100 data-selected:text-zinc-800 focus-visible:bg-zinc-200 data-selected:focus-visible:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-900 sm:py-1.5 dark:text-zinc-100 dark:data-selected:bg-zinc-800 dark:data-selected:text-zinc-100 dark:focus-visible:bg-zinc-900 dark:data-selected:focus-visible:bg-zinc-900 dark:focus-visible:outline-zinc-100"
                >
                  {label}
                  <CheckIcon
                    className="invisible size-4 group-data-selected:visible"
                    aria-hidden="true"
                  />
                </ListBoxOption>
              ))}
            </ListBox>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
