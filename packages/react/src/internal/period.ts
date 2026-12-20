import { dateFormat } from "./date-format.js";
import { getRovingFocusTarget } from "@comp0/core";
import { addDays, addMonths, clampISODate, parseISODate } from "./date.js";
import type { Warn } from "./dev.js";

export type Period = "month" | "week" | "year";

function yearString(year: number) {
  return String(year).padStart(4, "0");
}

function firstThursday(month: string) {
  const first = month + "-01";
  return addDays(first, (11 - parseISODate(first)!.getUTCDay()) % 7);
}

// The Thursday of an ISO week always belongs to its week-year. Use it as the
// page anchor too, so no week appears twice when paging across a month boundary.
export function periodOf(unit: Period, date: string) {
  if (unit === "year") return date.slice(0, 4);
  if (unit === "month") return date.slice(0, 7);
  const weekday = parseISODate(date)!.getUTCDay() || 7;
  const thursday = addDays(date, 4 - weekday);
  const year = thursday.slice(0, 4);
  const first = parseISODate(firstThursday(year + "-01"))!;
  const number = 1 + (parseISODate(thursday)!.getTime() - first.getTime()) / 604800000;
  return year + "-W" + String(number).padStart(2, "0");
}

function weekAnchor(value: string) {
  return addDays(firstThursday(value.slice(0, 4) + "-01"), (Number(value.slice(6)) - 1) * 7);
}

export function validPeriod(unit: Period, value: string) {
  if (typeof value !== "string" || value.startsWith("0000")) return false;
  if (unit === "year") return /^\d{4}$/.test(value);
  if (unit === "month") return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
  if (!/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(value)) return false;
  return weekAnchor(value).startsWith(value.slice(0, 4) + "-");
}

export function periodLimits(warn: Warn, unit: Period, min?: string, max?: string) {
  const lower = periodOf(unit, "0001-01-01");
  const upper = periodOf(unit, "9999-12-31");
  let start = min ?? lower;
  let end = max ?? upper;
  if (!validPeriod(unit, start)) {
    warn(unit + ":min", "Invalid minimum " + unit + ". Ignoring min.");
    start = lower;
  }
  if (!validPeriod(unit, end)) {
    warn(unit + ":max", "Invalid maximum " + unit + ". Ignoring max.");
    end = upper;
  }
  if (start > end) {
    warn(unit + ":range", "Minimum " + unit + " exceeds maximum. Ignoring both limits.");
    return { min: lower, max: upper };
  }
  return { min: start, max: end };
}

export function periodLocale(warn: Warn, locale?: string) {
  try {
    return Intl.getCanonicalLocales(locale)[0];
  } catch {
    warn("period:locale", "Invalid picker locale. Using the default locale.");
    return undefined;
  }
}

function format(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  return dateFormat(locale, { ...options, calendar: "gregory", timeZone: "UTC" });
}

export function periodLabel(unit: Period, value: string, locale?: string) {
  if (unit === "year") return value;
  if (unit === "month")
    return format(locale, { month: "long", year: "numeric" }).format(parseISODate(value + "-01")!);
  const monday = parseISODate(weekAnchor(value))!;
  monday.setUTCDate(monday.getUTCDate() - 3);
  const sunday = new Date(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  const range = format(locale, { month: "short", day: "numeric", year: "numeric" }).formatRange(
    monday,
    sunday,
  );
  // ICU versions disagree on thin spaces around the range separator. Normalize
  // just that punctuation so the server and browser hydrate the same label.
  return value.slice(5) + " · " + range.replace(/\u2009(?=–)|(?<=–)\u2009/g, " ");
}

type Limits = { min: string; max: string };
export type PeriodPage = ReturnType<typeof periodPage>;

export function periodPage(unit: Period, value: string, limits: Limits, locale?: string) {
  const columns = unit === "week" ? 1 : 3;
  const year = Number(value.slice(0, 4));
  let title = String(year);
  let keys: string[];
  let previous: string | undefined;
  let next: string | undefined;
  if (unit === "week") {
    const anchor = weekAnchor(value);
    const month = anchor.slice(0, 7);
    title = periodLabel("month", month, locale);
    const first = firstThursday(month);
    keys = [];
    for (let day = first; day.startsWith(month); day = addDays(day, 7)) {
      keys.push(periodOf("week", day));
    }
    const index = keys.indexOf(value);
    const shift = (amount: number) => {
      const target = addMonths(first, amount).slice(0, 7);
      const start = firstThursday(target);
      const day = addDays(start, 7 * index);
      return periodOf("week", day.startsWith(target) ? day : addDays(start, 21));
    };
    if (month !== "0001-01") previous = shift(-1);
    if (month !== "9999-12") next = shift(1);
  } else if (unit === "month") {
    keys = Array.from(
      { length: 12 },
      (_, index) => value.slice(0, 4) + "-" + String(index + 1).padStart(2, "0"),
    );
    if (year > 1) previous = yearString(year - 1) + value.slice(4);
    if (year < 9999) next = yearString(year + 1) + value.slice(4);
  } else {
    const first = year - ((year - 1) % 12);
    const last = Math.min(first + 11, 9999);
    title = yearString(first) + " – " + yearString(last);
    keys = Array.from({ length: last - first + 1 }, (_, index) => yearString(first + index));
    if (first > 1) previous = yearString(year - 12);
    if (last < 9999) next = yearString(Math.min(year + 12, 9999));
  }
  const { min, max } = limits;
  const items = keys.map((key) => ({ key, disabled: key < min || key > max }));
  const rows = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
  const index = keys.indexOf(value);
  return {
    items,
    rows,
    columns,
    title,
    index,
    value,
    previous: previous && keys[0]! > min ? clampISODate(previous, min, max) : undefined,
    next: next && keys.at(-1)! < max ? clampISODate(next, min, max) : undefined,
  };
}

export function periodNavigation(page: PeriodPage, key: string, ctrl: boolean, dir: "ltr" | "rtl") {
  const { index, items, columns, value } = page;
  if (key === "Home" || key === "End") {
    const row = page.rows[Math.floor(index / columns)]!;
    const scope = ctrl || columns === 1 ? items : row;
    return getRovingFocusTarget(scope, value, key);
  }
  if (ctrl) return;
  if (key === "PageUp") return page.previous ?? value;
  if (key === "PageDown") return page.next ?? value;
  if (key === "ArrowUp" || key === "ArrowDown") {
    if (columns === 1) {
      if (key === "ArrowDown" && index === items.length - 1 && page.next)
        return periodOf("week", addDays(weekAnchor(value), 7));
      if (key === "ArrowUp" && index === 0 && page.previous)
        return periodOf("week", addDays(weekAnchor(value), -7));
    }
    const column = items.filter((_, i) => i % columns === index % columns);
    return getRovingFocusTarget(column, value, key);
  }
  if (columns > 1)
    return getRovingFocusTarget(items, value, key, { dir, orientation: "horizontal" });
}

export function periodCellText(unit: Period, key: string, locale?: string) {
  if (unit === "month") return format(locale, { month: "long" }).format(parseISODate(key + "-01")!);
  return periodLabel(unit, key, locale);
}
