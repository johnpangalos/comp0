import { memo, useEffect, useRef, type ComponentProps } from "react";
import { dataAttr } from "@comp0/core";
import { isAfter, isBefore } from "../internal/date.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreMatch, type ValueStore } from "../internal/value-store.js";
import { calendarDayLabel, useCalendarContext } from "../calendar/calendar-shared.js";
import { useRangeCalendarContext } from "../date-range-picker/date-range-shared.js";

export type RangeCalendarCellProps = ComponentProps<"td"> &
  AsProp & {
    /** The cell's date as "YYYY-MM-DD". */
    date: string;
    /** Marks a leading or trailing day that belongs to a neighboring month. */
    outsideMonth?: boolean | undefined;
  };

/** A day cell. Its children are the visible day content and default to the day number. */
export function RangeCalendarCell(props: RangeCalendarCellProps) {
  const { date } = props;
  const rangeCalendar = useRangeCalendarContext("RangeCalendarCell");
  const calendar = useCalendarContext("RangeCalendarCell");
  const [start, end] = rangeCalendar.value;
  let previewStart = "";
  let previewEnd = "";
  if (start && !end && rangeCalendar.previewDate && rangeCalendar.previewDate !== start) {
    if (isBefore(rangeCalendar.previewDate, start)) {
      previewStart = rangeCalendar.previewDate;
      previewEnd = start;
    } else {
      previewStart = start;
      previewEnd = rangeCalendar.previewDate;
    }
  }
  const rangeStart = Boolean(start && date === start);
  const rangeEnd = Boolean(end && date === end);
  const inRange = Boolean(start && end && isAfter(date, start) && isBefore(date, end));
  const rangePreview = Boolean(
    previewStart && !isBefore(date, previewStart) && !isAfter(date, previewEnd),
  );
  let disabled = calendar.disabled;
  if (calendar.min && isBefore(date, calendar.min)) disabled = true;
  if (calendar.max && isAfter(date, calendar.max)) disabled = true;
  return (
    <RangeCalendarDay
      {...props}
      choosingEnd={Boolean(start && !end)}
      disabled={disabled}
      focusedDate={calendar.focusedDate}
      inRange={inRange}
      isToday={date === calendar.today}
      locale={calendar.locale}
      rangeEnd={rangeEnd}
      rangePreview={rangePreview}
      rangeStart={rangeStart}
      selectDate={calendar.selectDate}
      setPreviewDate={rangeCalendar.setPreviewDate}
      takeFocusRequest={calendar.takeFocusRequest}
    />
  );
}

type RangeCalendarDayProps = RangeCalendarCellProps & {
  /** The start is picked and the end is not, so pointing at a day previews the range. */
  choosingEnd: boolean;
  disabled: boolean;
  focusedDate: ValueStore<string>;
  inRange: boolean;
  isToday: boolean;
  locale: string | undefined;
  rangeEnd: boolean;
  rangePreview: boolean;
  rangeStart: boolean;
  selectDate: (iso: string) => void;
  setPreviewDate: (iso: string) => void;
  takeFocusRequest: () => boolean;
};

/** Memoized so previewing a range renders the days it reaches instead of the whole month. */
const RangeCalendarDay = memo(function RangeCalendarDay({
  as,
  date,
  outsideMonth,
  children,
  choosingEnd,
  disabled,
  focusedDate,
  inRange,
  isToday,
  locale,
  rangeEnd,
  rangePreview,
  rangeStart,
  selectDate,
  setPreviewDate,
  takeFocusRequest,
  ...props
}: RangeCalendarDayProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const isFocusedDate = useStoreMatch(focusedDate, date);
  const selected = rangeStart || rangeEnd || inRange;
  const label = calendarDayLabel(date, locale);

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
      data-comp0="range-calendar-cell"
      {...props}
      aria-selected={selected || undefined}
      data-outside-month={dataAttr(Boolean(outsideMonth))}
      data-selected={dataAttr(selected)}
      data-range-start={dataAttr(rangeStart)}
      data-range-end={dataAttr(rangeEnd)}
      data-in-range={dataAttr(inRange)}
      data-range-preview={dataAttr(rangePreview)}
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
        data-range-start={dataAttr(rangeStart)}
        data-range-end={dataAttr(rangeEnd)}
        data-in-range={dataAttr(inRange)}
        data-range-preview={dataAttr(rangePreview)}
        data-today={dataAttr(isToday)}
        onFocus={() => {
          if (!disabled && choosingEnd) setPreviewDate(date);
        }}
        onBlur={() => setPreviewDate("")}
        onPointerEnter={() => {
          if (!disabled && choosingEnd) setPreviewDate(date);
        }}
        onPointerLeave={() => setPreviewDate("")}
        onClick={() => {
          if (!disabled) selectDate(date);
        }}
      >
        {children ?? String(Number(date.slice(8)))}
      </button>
    </Part>
  );
});
