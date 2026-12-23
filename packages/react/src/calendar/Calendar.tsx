import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { dataAttr, useControllableState, useEventCallback } from "@comp0/core";
import { addMonths, clampISODate, isValidISODate, todayISODate } from "../internal/date.js";
import { CalendarContext, resolveWeekStart } from "./calendar-shared.js";
import { useOptionalDatePickerContext } from "../internal/date-shared.js";
import { usePopoverContext } from "../internal/overlay/index.js";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { createValueStore } from "../internal/value-store.js";

export type CalendarProps = RootProps<{
  id?: string | undefined;
  children?: ReactNode | undefined;
  /** The selected date as "YYYY-MM-DD". */
  value?: string | undefined;
  defaultValue?: string | undefined;
  /** Receives the selected ISO date ("YYYY-MM-DD") rather than a native ChangeEvent. */
  onChange?: ((value: string) => void) | undefined;
  /** Earliest selectable date as "YYYY-MM-DD". */
  min?: string | undefined;
  /** Latest selectable date as "YYYY-MM-DD". */
  max?: string | undefined;
  /** BCP 47 tag for month and weekday names; defaults to the browser locale. */
  locale?: string | undefined;
  disabled?: boolean | undefined;
}>;

export function Calendar({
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
}: CalendarProps) {
  const generatedId = useId();
  const picker = useOptionalDatePickerContext();
  const popover = usePopoverContext();
  const resolvedDisabled = Boolean(disabled || picker?.disabled);
  const [ownValue, setOwnValue] = useControllableState({
    value,
    defaultValue: defaultValue ?? "",
    onChange,
  });
  const adoptsPicker = picker !== null && value === undefined && defaultValue === undefined;
  let selected = ownValue;
  if (adoptsPicker && picker) selected = picker.value;
  const today = todayISODate();
  const [focusedDate] = useState(() => {
    let initial = today;
    if (isValidISODate(selected)) initial = selected;
    return createValueStore(clampISODate(initial, min, max));
  });
  const [visibleMonth, setVisibleMonth] = useState(() => focusedDate.get().slice(0, 7));
  const setFocused = (next: string) => {
    focusedDate.set(next);
    const nextMonth = next.slice(0, 7);
    setVisibleMonth((current) => (current === nextMonth ? current : nextMonth));
  };
  const focusRequested = useRef(false);
  // A DateField sharing the picker (or a controlled value prop) can change the
  // selection while the grid is closed or unfocused; follow it so the visible
  // month always contains the selection.
  useEffect(() => {
    const next = isValidISODate(selected)
      ? clampISODate(selected, min, max)
      : clampISODate(focusedDate.get(), min, max);
    focusedDate.set(next);
    const nextMonth = next.slice(0, 7);
    setVisibleMonth((current) => (current === nextMonth ? current : nextMonth));
  }, [focusedDate, selected, min, max]);

  const setValue = (iso: string) => {
    if (adoptsPicker && picker) {
      const changed = iso !== picker.value;
      picker.setValue(iso);
      if (changed) onChange?.(iso);
      return;
    }
    setOwnValue(iso);
  };
  // Stable, so memoized day cells do not all render again when the selection changes.
  const selectDate = useEventCallback((iso: string) => {
    if (resolvedDisabled) return;
    setValue(iso);
    setFocused(clampISODate(iso, min, max));
    if (picker && popover) popover.requestClose();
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
  const context = {
    disabled: resolvedDisabled,
    focusedDate,
    headerId: `${id ?? generatedId}-calendar-header`,
    locale,
    max,
    min,
    today,
    value: selected,
    visibleMonth,
    weekStart: resolveWeekStart(locale),
    focusDate,
    moveMonth,
    selectDate,
    takeFocusRequest,
  };

  const Root = rootElement(as);
  return (
    <CalendarContext value={context}>
      <Root
        data-comp0="calendar"
        {...props}
        id={id}
        data-disabled={dataAttr(resolvedDisabled)}
        data-value={selected || undefined}
      >
        {children}
      </Root>
    </CalendarContext>
  );
}
