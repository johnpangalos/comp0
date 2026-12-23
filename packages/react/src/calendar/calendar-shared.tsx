import { dateFormat } from "../internal/date-format.js";
import { parseISODate } from "../internal/date.js";
import { createRequiredContext } from "../internal/context.js";
import { type ValueStore } from "../internal/value-store.js";

export type CalendarContextValue = {
  disabled: boolean;
  /** The date whose grid cell holds the roving tabIndex, as "YYYY-MM-DD". */
  focusedDate: ValueStore<string>;
  headerId: string;
  locale: string | undefined;
  max: string | undefined;
  min: string | undefined;
  /** Today's date as "YYYY-MM-DD" for data-today marking. */
  today: string;
  /** The selected date as "YYYY-MM-DD", or "" when nothing is selected. */
  value: string;
  /** The month the grid shows, as "YYYY-MM"; always the focused date's month. */
  visibleMonth: string;
  /** First day of the week, 1 = Monday through 7 = Sunday. */
  weekStart: number;
  /** Moves the roving focus to a clamped date and asks its cell to take DOM focus. */
  focusDate: (iso: string) => void;
  /**
   * Shifts the visible month, leaving DOM focus on the header buttons. A button that the move
   * disables passes `focusDay`, so focus goes to the grid instead of being lost.
   */
  moveMonth: (amount: number, focusDay?: boolean) => void;
  selectDate: (iso: string) => void;
  /** Consumes a pending keyboard-navigation focus request; only the focused cell asks. */
  takeFocusRequest: () => boolean;
};

export const [CalendarContext, useCalendarContext] =
  createRequiredContext<CalendarContextValue>("Calendar");

type LocaleWithWeekInfo = Intl.Locale & {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
};

const weekStarts = new Map<string, number>();

/** First day of the week (1 = Monday … 7 = Sunday) from Intl.Locale weekInfo, Monday fallback. */
export function resolveWeekStart(locale: string | undefined): number {
  let tag = locale;
  if (!tag && typeof navigator !== "undefined") tag = navigator.language;
  const key = tag ?? "en";
  const cached = weekStarts.get(key);
  if (cached !== undefined) return cached;
  let result = 1;
  try {
    const resolved = new Intl.Locale(key) as LocaleWithWeekInfo;
    const weekInfo = resolved.getWeekInfo?.() ?? resolved.weekInfo;
    if (weekInfo && weekInfo.firstDay >= 1 && weekInfo.firstDay <= 7) result = weekInfo.firstDay;
  } catch {
    // Malformed locale tags fall back to a Monday start below.
  }
  if (weekStarts.size >= 32) weekStarts.clear();
  weekStarts.set(key, result);
  return result;
}

/** UTC-noon Date for the first day of an ISO month ("YYYY-MM"). */
export function monthStartDate(visibleMonth: string): Date {
  return parseISODate(`${visibleMonth}-01`) ?? new Date();
}

/** Weekday numbers (1 = Monday … 7 = Sunday) in display order for a week start. */
export function weekdayOrder(weekStart: number): number[] {
  return Array.from({ length: 7 }, (_, index) => ((weekStart - 1 + index) % 7) + 1);
}

/** Localized name for a weekday number; 2024-01-01 is a Monday, so day n is Jan n 2024. */
export function weekdayName(
  locale: string | undefined,
  weekday: number,
  width: "narrow" | "long",
): string {
  const date = new Date(Date.UTC(2024, 0, weekday, 12));
  return dateFormat(locale, { weekday: width, timeZone: "UTC" }).format(date);
}

/** ISO weekday number (1 = Monday … 7 = Sunday) of an ISO date. */
export function isoWeekday(iso: string): number {
  const date = parseISODate(iso);
  if (!date) return 1;
  const day = date.getUTCDay();
  if (day === 0) return 7;
  return day;
}

export function calendarDayLabel(date: string, locale: string | undefined) {
  const parsed = parseISODate(date);
  if (!parsed) return date;
  return dateFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(parsed);
}
