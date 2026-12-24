import { memo, useEffect, useRef, type ComponentProps } from "react";
import { dataAttr } from "@comp0/core";
import { isAfter, isBefore } from "../internal/date.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreMatch, type ValueStore } from "../internal/value-store.js";
import { calendarDayLabel, useCalendarContext } from "./calendar-shared.js";

export type CalendarCellProps = ComponentProps<"td"> &
  AsProp & {
    /** The cell's date as "YYYY-MM-DD". */
    date: string;
    /** Marks a leading or trailing day that belongs to a neighboring month. */
    outsideMonth?: boolean | undefined;
  };

/** A day cell. Its children are the visible day content and default to the day number. */
export function CalendarCell(props: CalendarCellProps) {
  const { date } = props;
  const calendar = useCalendarContext("CalendarCell");
  let disabled = calendar.disabled;
  if (calendar.min && isBefore(date, calendar.min)) disabled = true;
  if (calendar.max && isAfter(date, calendar.max)) disabled = true;
  return (
    <CalendarDay
      {...props}
      disabled={disabled}
      focusedDate={calendar.focusedDate}
      isToday={date === calendar.today}
      locale={calendar.locale}
      selected={date === calendar.value}
      selectDate={calendar.selectDate}
      takeFocusRequest={calendar.takeFocusRequest}
    />
  );
}

type CalendarDayProps = CalendarCellProps & {
  disabled: boolean;
  focusedDate: ValueStore<string>;
  isToday: boolean;
  locale: string | undefined;
  selected: boolean;
  selectDate: (iso: string) => void;
  takeFocusRequest: () => boolean;
};

/** Memoized so picking a date renders the old and new day instead of the whole month. */
const CalendarDay = memo(function CalendarDay({
  as,
  date,
  outsideMonth,
  children,
  disabled,
  focusedDate,
  isToday,
  locale,
  selected,
  selectDate,
  takeFocusRequest,
  ...props
}: CalendarDayProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const isFocusedDate = useStoreMatch(focusedDate, date);
  const label = calendarDayLabel(date, locale);
  // Keyboard navigation re-renders the grid before focus can move; the newly
  // focused cell claims the pending request once it exists in the DOM.
  useEffect(() => {
    if (isFocusedDate && takeFocusRequest()) buttonRef.current?.focus();
  });

  let tabIndex = -1;
  if (isFocusedDate) tabIndex = 0;
  let current: "date" | undefined;
  if (isToday) current = "date";

  const Part = partElement(as, "td");
  return (
    <Part
      data-comp0="calendar-cell"
      {...props}
      aria-selected={selected || undefined}
      data-outside-month={dataAttr(Boolean(outsideMonth))}
      data-selected={dataAttr(selected)}
      data-today={dataAttr(isToday)}
      data-disabled={dataAttr(disabled)}
      data-value={date}
    >
      <button
        type="button"
        ref={buttonRef}
        tabIndex={tabIndex}
        disabled={disabled}
        aria-label={label}
        aria-current={current}
        aria-pressed={selected || undefined}
        data-outside-month={dataAttr(Boolean(outsideMonth))}
        data-selected={dataAttr(selected)}
        data-today={dataAttr(isToday)}
        onClick={() => {
          if (!disabled) selectDate(date);
        }}
      >
        {children ?? String(Number(date.slice(8)))}
      </button>
    </Part>
  );
});
