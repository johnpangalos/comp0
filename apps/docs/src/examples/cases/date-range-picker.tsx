import { useState } from "react";
import {
  CalendarHeader,
  CalendarNextButton,
  CalendarPreviousButton,
  DateRangePicker,
  DateRangePickerEndField,
  DateRangePickerPopover,
  DateRangePickerStartField,
  DateRangePickerTrigger,
  FieldError,
  Label,
  RangeCalendar,
  RangeCalendarGrid,
} from "@comp0/react";
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/20/solid";

export function Example() {
  const [value, setValue] = useState<[string, string]>(["2026-07-14", "2026-07-18"]);
  const invalid = Boolean(value[0] && value[1] && value[0] > value[1]);
  return (
    <DateRangePicker as="div" name="stay" value={value} onChange={setValue} invalid={invalid}>
      <Label className="mb-2 block text-sm font-medium">Stay dates</Label>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <span className="grid min-w-0 sm:w-36 gap-1 text-xs text-zinc-600 dark:text-zinc-400">
          Check-in
          <span className="overflow-hidden rounded-lg border border-zinc-500 bg-white outline-zinc-900 focus-within:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:outline-zinc-100">
            <DateRangePickerStartField
              aria-label="Check-in"
              className="w-[calc(100%+2.5rem)] border-0 bg-transparent px-2 py-2 text-sm text-zinc-950 outline-none dark:text-zinc-50 [&::-webkit-calendar-picker-indicator]:hidden"
            />
          </span>
        </span>
        <span className="grid min-w-0 sm:w-36 gap-1 text-xs text-zinc-600 dark:text-zinc-400">
          Check-out
          <span className="overflow-hidden rounded-lg border border-zinc-500 bg-white outline-zinc-900 focus-within:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:outline-zinc-100">
            <DateRangePickerEndField
              aria-label="Check-out"
              className="w-[calc(100%+2.5rem)] border-0 bg-transparent px-2 py-2 text-sm text-zinc-950 outline-none dark:text-zinc-50 [&::-webkit-calendar-picker-indicator]:hidden"
            />
          </span>
        </span>
        <DateRangePickerTrigger className="col-start-2 row-start-1 row-span-2 self-end sm:col-start-3 sm:row-span-1 inline-flex h-9.5 items-center justify-center rounded-lg border border-zinc-950/15 px-2.5 text-sm outline-zinc-900 focus-visible:outline-2 dark:border-white/15 dark:outline-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
          <CalendarDaysIcon className="size-4" aria-hidden="true" />
        </DateRangePickerTrigger>
      </div>
      <FieldError className="mt-1 text-sm text-red-700 dark:text-red-300">
        Check-out must be on or after check-in.
      </FieldError>
      <DateRangePickerPopover
        placement="bottom end"
        offset={4}
        className="rounded-lg border border-zinc-950/10 bg-white p-3 shadow-xl dark:border-white/10 dark:bg-zinc-900"
      >
        <RangeCalendar>
          <div className="mb-2 flex items-center justify-between">
            <CalendarPreviousButton className="rounded-md p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <ChevronLeftIcon className="size-4" aria-hidden="true" />
            </CalendarPreviousButton>
            <CalendarHeader className="text-sm font-semibold" />
            <CalendarNextButton className="rounded-md p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </CalendarNextButton>
          </div>
          <RangeCalendarGrid className="border-separate border-spacing-0 text-sm [&_button]:size-8 sm:[&_button]:size-9 [&_th]:pb-2 [&_th]:text-xs [&_th]:font-normal [&_th]:text-zinc-500 dark:[&_th]:text-zinc-400 [&_td[data-range-start]]:rounded-l-md [&_td[data-range-end]]:rounded-r-md [&_button]:outline-zinc-900 [&_button:focus-visible]:rounded [&_button:focus-visible]:outline-2 [&_button:hover]:rounded [&_button:hover]:bg-zinc-100 [&_td]:p-0 [&_td[data-outside-month]]:text-zinc-600 dark:[&_td[data-outside-month]]:text-zinc-400 [&_td[data-in-range]]:bg-zinc-100 [&_td[data-in-range]_button:hover]:bg-zinc-200 [&_td[data-range-end]]:bg-zinc-900 [&_td[data-range-end]_button]:text-white [&_td[data-range-end]_button:hover]:bg-zinc-900 [&_td[data-range-preview]]:bg-zinc-100 [&_td[data-range-preview]_button:hover]:bg-zinc-200 [&_td[data-range-start]]:bg-zinc-900 [&_td[data-range-start]_button]:text-white [&_td[data-range-start]_button:hover]:bg-zinc-900 dark:[&_button]:outline-zinc-100 dark:[&_button:hover]:bg-zinc-800 dark:[&_td[data-in-range]]:bg-zinc-800 dark:[&_td[data-in-range]_button:hover]:bg-zinc-800 dark:[&_td[data-range-end]_button:hover]:bg-zinc-200 dark:[&_td[data-range-end]]:bg-zinc-100 dark:[&_td[data-range-end]_button]:text-zinc-900 dark:[&_td[data-range-preview]]:bg-zinc-800 dark:[&_td[data-range-preview]_button:hover]:bg-zinc-900 dark:[&_td[data-range-start]_button:hover]:bg-zinc-200 dark:[&_td[data-range-start]]:bg-zinc-100 dark:[&_td[data-range-start]_button]:text-zinc-900" />
        </RangeCalendar>
      </DateRangePickerPopover>
    </DateRangePicker>
  );
}
