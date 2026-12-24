import { Label } from "@comp0/react";
import {
  Calendar,
  CalendarGrid,
  CalendarHeader,
  CalendarNextButton,
  CalendarPreviousButton,
  DateField,
  DatePicker,
  DatePickerPopover,
  DatePickerTrigger,
} from "@comp0/react";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/16/solid";

export function Example() {
  return (
    <DatePicker
      as="div"
      className="flex w-full max-w-xs flex-col gap-1.5"
      defaultValue="2026-07-14"
    >
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
        Reservation date
      </Label>
      <div className="flex gap-1.5">
        <div className="w-full overflow-hidden rounded-lg border border-zinc-500 bg-white outline-zinc-900 focus-within:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:outline-zinc-100">
          <DateField className="w-[calc(100%+2.5rem)] border-0 bg-transparent px-3 py-2.5 text-base text-zinc-950 outline-none sm:py-2 sm:text-sm dark:text-zinc-50 [&::-webkit-calendar-picker-indicator]:hidden" />
        </div>
        <DatePickerTrigger className="rounded-lg border border-zinc-950/10 bg-white px-3 text-zinc-700 outline-zinc-900 focus-visible:outline-2 data-open:bg-zinc-100 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:outline-zinc-100 dark:data-open:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
          <CalendarIcon className="size-4" aria-hidden="true" />
        </DatePickerTrigger>
      </div>
      <DatePickerPopover
        placement="bottom end"
        offset={4}
        className="rounded-lg border-0 bg-white p-3 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
      >
        <Calendar>
          <div className="flex items-center justify-between gap-2 pb-2">
            <CalendarPreviousButton className="inline-flex size-8 items-center justify-center rounded-md text-zinc-700 outline-zinc-900 hover:bg-zinc-100 focus-visible:outline-2 dark:text-zinc-300 dark:outline-zinc-100 dark:hover:bg-zinc-800">
              <ChevronLeftIcon className="size-4" aria-hidden="true" />
            </CalendarPreviousButton>
            <CalendarHeader className="text-base font-medium text-zinc-900 sm:text-sm dark:text-zinc-100" />
            <CalendarNextButton className="inline-flex size-8 items-center justify-center rounded-md text-zinc-700 outline-zinc-900 hover:bg-zinc-100 focus-visible:outline-2 dark:text-zinc-300 dark:outline-zinc-100 dark:hover:bg-zinc-800">
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </CalendarNextButton>
          </div>
          <CalendarGrid className="border-separate border-spacing-0.5 [&_td]:p-0 [&_td]:text-center [&_td_button]:size-8 sm:[&_td_button]:size-9 [&_td_button]:rounded-md [&_td_button]:text-base [&_td_button]:text-zinc-800 [&_td_button]:outline-zinc-900 [&_td_button]:hover:bg-zinc-100 [&_td_button]:focus-visible:outline-2 [&_td_button[data-outside-month]]:text-zinc-600 [&_td_button[data-selected]]:bg-zinc-900 [&_td_button[data-selected]]:text-white [&_td_button[data-selected]:hover]:bg-zinc-900 sm:[&_td_button]:text-sm dark:[&_td_button]:text-zinc-100 dark:[&_td_button]:outline-zinc-100 dark:[&_td_button]:hover:bg-zinc-800 dark:[&_td_button[data-outside-month]]:text-zinc-400 dark:[&_td_button[data-selected]]:bg-zinc-100 dark:[&_td_button[data-selected]]:text-zinc-950 dark:[&_td_button[data-selected]:hover]:bg-zinc-100 [&_th]:pb-1 [&_th]:text-sm [&_th]:font-normal [&_th]:text-zinc-500 dark:[&_th]:text-zinc-400" />
        </Calendar>
      </DatePickerPopover>
    </DatePicker>
  );
}
