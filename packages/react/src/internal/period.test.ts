import { expect, it, vi } from "vitest";
import {
  periodLimits,
  periodOf,
  periodPage,
  validPeriod,
  periodNavigation,
  periodLabel,
} from "./period.js";

it("keeps all seven days of a cross-year ISO week together and rejects nonexistent week 53", () => {
  expect(periodOf("week", "2020-12-28")).toBe("2020-W53");
  expect(periodOf("week", "2021-01-03")).toBe("2020-W53");
  expect(periodOf("week", "2021-01-04")).toBe("2021-W01");
  expect(periodOf("week", "2024-12-30")).toBe("2025-W01");
  expect(validPeriod("week", "2020-W53")).toBe(true);
  for (const key of ["2021-W53", "2024-W00", "2024-W1", "0000-W01"])
    expect(validPeriod("week", key)).toBe(false);
  expect(validPeriod("month", "2024-13")).toBe(false);
  expect(validPeriod("year", "2024-01")).toBe(false);
});

it("pages through a 53-week year without omitting or repeating a week", () => {
  const limits = periodLimits(vi.fn(), "week", "2020-W01", "2020-W53");
  const weeks: string[] = [];
  let key: string | undefined = limits.min;
  while (key && weeks.length < 54) {
    const page = periodPage("week", key, limits);
    weeks.push(...page.items.map((item) => item.key));
    key = page.next;
  }
  expect(weeks).toEqual(
    Array.from({ length: 53 }, (_, index) => "2020-W" + String(index + 1).padStart(2, "0")),
  );
});

it("keeps first and last pages within the supported four-digit years", () => {
  for (const unit of ["year", "month", "week"] as const) {
    const warn = vi.fn();
    const limits = periodLimits(warn, unit);
    for (const key of [limits.min, limits.max]) {
      expect(validPeriod(unit, key)).toBe(true);
      expect(periodLabel(unit, key)).toBeTruthy();
      const page = periodPage(unit, key, limits);
      expect(page.items[page.index]?.key).toBe(key);
      expect(page.items.every((item) => validPeriod(unit, item.key))).toBe(true);
      expect(key === limits.min ? page.previous : page.next).toBeUndefined();
    }
    expect(warn).not.toHaveBeenCalled();
  }
});

it("respects partial pages, reversed writing direction and page boundaries", () => {
  const limits = periodLimits(vi.fn(), "month", "2026-02", "2027-01");
  const page = periodPage("month", "2026-03", limits);
  expect(periodNavigation(page, "ArrowRight", false, "rtl")).toBe("2026-02");
  expect(periodNavigation(page, "Home", false, "ltr")).toBe("2026-02");
  expect(periodNavigation(page, "PageDown", false, "ltr")).toBe("2027-01");
  expect(page.previous).toBeUndefined();
});

it("normalizes thin spaces only around the week range separator", () => {
  const range = vi.spyOn(Intl.DateTimeFormat.prototype, "formatRange");
  try {
    range.mockReturnValue("28\u2009Dec\u2009–\u20093 Jan");
    expect(periodLabel("week", "2026-W53", "en-GB")).toBe("W53 · 28\u2009Dec – 3 Jan");
    range.mockReturnValue("28 Dec–3 Jan");
    expect(periodLabel("week", "2026-W53", "en-GB")).toBe("W53 · 28 Dec–3 Jan");
  } finally {
    range.mockRestore();
  }
});
