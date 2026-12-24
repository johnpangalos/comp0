import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { CalendarHeader, CalendarNextButton, CalendarPreviousButton } from "../index.js";
import { RangeCalendar, RangeCalendarCell, RangeCalendarGrid } from "./index.js";

async function start(bounds: { max?: string } = {}) {
  const view = setup(
    <RangeCalendar as="div" locale="en-US" defaultValue={["2026-07-14", "2026-07-18"]} {...bounds}>
      <CalendarPreviousButton />
      <CalendarHeader />
      <CalendarNextButton />
      <RangeCalendarGrid>
        {(cell) => <RangeCalendarCell date={cell.iso} outsideMonth={cell.outsideMonth} />}
      </RangeCalendarGrid>
    </RangeCalendar>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("range calendar for a screen reader", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-07-20T12:00:00Z") });
  });
  afterEach(async () => {
    await act(() => virtual.stop());
    vi.useRealTimers();
  });

  it("reads a multi-selectable grid with every day of the range selected, and today", async () => {
    await start();
    const spoken = await read(230);
    expect(spoken).toContain("grid, July 2026, multi-selectable");
    expect(spoken).toContain("gridcell, 14, selected");
    expect(spoken).toContain("gridcell, 16, selected");
    expect(spoken).toContain("gridcell, 18, selected");
    expect(spoken).toContain("button, Monday, July 20, 2026, current date");
  });

  it("says each day as arrows move and drops the old range when a new one starts", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Saturday, July 18, 2026, pressed");
    await user.keyboard("{ArrowRight}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Sunday, July 19, 2026");
    await act(() => virtual.clearSpokenPhraseLog());
    const spoken = await read(230);
    expect(spoken).toContain("gridcell, 19, selected");
    expect(spoken).not.toContain("gridcell, 14, selected");
  });

  it("says the month a header button moves to", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: June 2026");
  });

  it("moves to a day when Next month runs out", async () => {
    const { user } = await start({ max: "2026-08-10" });
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      "button, Monday, August 10, 2026",
      "polite: August 2026",
    ]);
  });

  it("says a focused day in the range is pressed, and drops it for a new range", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Saturday, July 18, 2026, pressed");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Sunday, July 19, 2026");
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Sunday, July 19, 2026, pressed");
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Saturday, July 18, 2026");
  });
});
