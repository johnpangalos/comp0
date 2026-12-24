import {
  CalendarHeader,
  CalendarNextButton,
  CalendarPreviousButton,
  RangeCalendar,
  RangeCalendarCell,
  RangeCalendarGrid,
} from "@comp0/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/20/solid";

export function Example() {
  return (
    <RangeCalendar
      as="div"
      className="rounded-xl border border-zinc-950/10 bg-white p-2 shadow-xs sm:p-3 dark:border-white/10 dark:bg-zinc-900"
      defaultValue={["2026-07-14", "2026-07-18"]}
    >
      <div className="mb-2 flex items-center justify-between">
        <CalendarPreviousButton className="rounded-md p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
          <ChevronLeftIcon className="size-4" aria-hidden="true" />
        </CalendarPreviousButton>
        <CalendarHeader className="text-sm font-semibold" />
        <CalendarNextButton className="rounded-md p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
          <ChevronRightIcon className="size-4" aria-hidden="true" />
        </CalendarNextButton>
      </div>
      <RangeCalendarGrid className="border-separate border-spacing-0 text-sm [&_button]:size-8 sm:[&_button]:size-9 [&_th]:pb-2 [&_th]:text-xs [&_th]:font-normal [&_th]:text-zinc-500 dark:[&_th]:text-zinc-400 [&_td[data-range-start]]:rounded-l-md [&_td[data-range-end]]:rounded-r-md [&_button]:outline-zinc-900 [&_button:focus-visible]:rounded [&_button:focus-visible]:outline-2 [&_button:hover]:rounded [&_button:hover]:bg-zinc-100 [&_td]:p-0 [&_td[data-outside-month]]:text-zinc-600 dark:[&_td[data-outside-month]]:text-zinc-400 [&_td[data-in-range]]:bg-zinc-100 [&_td[data-in-range]_button:hover]:bg-zinc-200 [&_td[data-range-end]]:bg-zinc-900 [&_td[data-range-end]_button]:text-white [&_td[data-range-end]_button:hover]:bg-zinc-900 [&_td[data-range-preview]]:bg-zinc-100 [&_td[data-range-preview]_button:hover]:bg-zinc-200 [&_td[data-range-start]]:bg-zinc-900 [&_td[data-range-start]_button]:text-white [&_td[data-range-start]_button:hover]:bg-zinc-900 dark:[&_button]:outline-zinc-100 dark:[&_button:hover]:bg-zinc-800 dark:[&_td[data-in-range]]:bg-zinc-800 dark:[&_td[data-in-range]_button:hover]:bg-zinc-800 dark:[&_td[data-range-end]_button:hover]:bg-zinc-200 dark:[&_td[data-range-end]]:bg-zinc-100 dark:[&_td[data-range-end]_button]:text-zinc-900 dark:[&_td[data-range-preview]]:bg-zinc-800 dark:[&_td[data-range-preview]_button:hover]:bg-zinc-900 dark:[&_td[data-range-start]_button:hover]:bg-zinc-200 dark:[&_td[data-range-start]]:bg-zinc-100 dark:[&_td[data-range-start]_button]:text-zinc-900">
        {(cell) => <RangeCalendarCell date={cell.iso} outsideMonth={cell.outsideMonth} />}
      </RangeCalendarGrid>
    </RangeCalendar>
  );
}
