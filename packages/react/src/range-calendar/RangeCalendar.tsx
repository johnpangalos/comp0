import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { dataAttr, useControllableState, useEventCallback } from "@comp0/core";
import {
  addMonths,
  clampISODate,
  isBefore,
  isValidISODate,
  todayISODate,
} from "../internal/date.js";
import { CalendarContext, resolveWeekStart } from "../calendar/calendar-shared.js";
import {
  RangeCalendarContext,
  useOptionalDateRangePickerContext,
  type DateRange,
} from "../date-range-picker/date-range-shared.js";
import { usePopoverContext } from "../internal/overlay/index.js";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { createValueStore } from "../internal/value-store.js";

export type { DateRange } from "../date-range-picker/date-range-shared.js";

export type RangeCalendarProps = RootProps<{
  id?: string | undefined;
  children?: ReactNode | undefined;
  /** The selected [start, end] dates as "YYYY-MM-DD" strings. An empty end is an incomplete range. */
  value?: DateRange | undefined;
  defaultValue?: DateRange | undefined;
  /** Receives the selected [start, end] ISO dates rather than a native ChangeEvent. */
  onChange?: ((value: DateRange) => void) | undefined;
  /** Earliest selectable date as "YYYY-MM-DD". */
  min?: string | undefined;
  /** Latest selectable date as "YYYY-MM-DD". */
  max?: string | undefined;
  /** BCP 47 tag for month and weekday names; defaults to the browser locale. */
  locale?: string | undefined;
  disabled?: boolean | undefined;
}>;

export function RangeCalendar({
  as,
  children,
  id,
  value,
  defaultValue,
  onChange,
  min,
  max,
  locale,
  disabled,
  ...props
}: RangeCalendarProps) {
  const generatedId = useId();
  const picker = useOptionalDateRangePickerContext();
  const popover = usePopoverContext();
  const resolvedDisabled = Boolean(disabled || picker?.disabled);
  const [ownValue, setOwnValue] = useControllableState<DateRange>({
    value,
    defaultValue: defaultValue ?? ["", ""],
    onChange,
  });
  const adoptsPicker = picker !== null && value === undefined && defaultValue === undefined;
  let range = ownValue;
  if (adoptsPicker && picker) range = picker.value;
  const [start, end] = range;
  const today = todayISODate();
  const [focusedDate] = useState(() => {
    let initial = today;
    if (isValidISODate(end)) initial = end;
    else if (isValidISODate(start)) initial = start;
    return createValueStore(clampISODate(initial, min, max));
  });
  const [visibleMonth, setVisibleMonth] = useState(() => focusedDate.get().slice(0, 7));
  const setFocused = (next: string) => {
    focusedDate.set(next);
    const nextMonth = next.slice(0, 7);
    setVisibleMonth((current) => (current === nextMonth ? current : nextMonth));
  };
  const [previewDate, setPreviewDate] = useState("");
  const focusRequested = useRef(false);

  useEffect(() => {
    let next: string;
    if (isValidISODate(end)) next = clampISODate(end, min, max);
    else if (isValidISODate(start)) next = clampISODate(start, min, max);
    else next = clampISODate(focusedDate.get(), min, max);
    focusedDate.set(next);
    const nextMonth = next.slice(0, 7);
    setVisibleMonth((current) => (current === nextMonth ? current : nextMonth));
  }, [focusedDate, end, start, min, max]);

  const setRange = (next: DateRange) => {
    if (adoptsPicker && picker) {
      const changed = next[0] !== picker.value[0] || next[1] !== picker.value[1];
      picker.setValue(next);
      if (changed) onChange?.(next);
      return;
    }
    setOwnValue(next);
  };
  // Stable, so memoized day cells do not all render again when the selection changes.
  const selectDate = useEventCallback((iso: string) => {
    if (resolvedDisabled) return;
    setPreviewDate("");
    let next: DateRange = [iso, ""];
    if (start && !end) {
      if (isBefore(iso, start)) next = [iso, start];
      else next = [start, iso];
    }
    setRange(next);
    setFocused(clampISODate(iso, min, max));
    if (next[1] && picker && popover) popover.requestClose();
  });
  const focusDate = (iso: string) => {
    if (resolvedDisabled) return;
    const next = clampISODate(iso, min, max);
    if (next === focusedDate.get()) return;
    focusRequested.current = true;
    setFocused(next);
  };
  const moveMonth = (amount: number, focusDay?: boolean) => {
    if (resolvedDisabled) return;
    if (focusDay) focusRequested.current = true;
    setFocused(clampISODate(addMonths(focusedDate.get(), amount), min, max));
  };
  const takeFocusRequest = () => {
    const requested = focusRequested.current;
    focusRequested.current = false;
    return requested;
  };
  const calendarContext = {
    disabled: resolvedDisabled,
    focusedDate,
    headerId: `${id ?? generatedId}-range-calendar-header`,
    locale,
    max,
    min,
    today,
    value: end || start,
    visibleMonth,
    weekStart: resolveWeekStart(locale),
    focusDate,
    moveMonth,
    selectDate,
    takeFocusRequest,
  };

  const Root = rootElement(as);
  return (
    <CalendarContext value={calendarContext}>
      <RangeCalendarContext value={{ previewDate, value: range, setPreviewDate }}>
        <Root
          data-comp0="range-calendar"
          {...props}
          id={id}
          data-disabled={dataAttr(resolvedDisabled)}
          data-complete={dataAttr(Boolean(start && end))}
          data-start-value={start || undefined}
          data-end-value={end || undefined}
        >
          {children}
        </Root>
      </RangeCalendarContext>
    </CalendarContext>
  );
}
