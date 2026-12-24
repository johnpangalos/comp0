import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarHeader,
  CalendarNextButton,
  CalendarPreviousButton,
} from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start(bounds: { min?: string; max?: string } = {}) {
  const view = setup(
    <Calendar as="div" locale="en-US" defaultValue="2026-07-14" {...bounds}>
      <CalendarPreviousButton />
      <CalendarHeader />
      <CalendarNextButton />
      <CalendarGrid>
        {(cell) => <CalendarCell date={cell.iso} outsideMonth={cell.outsideMonth} />}
      </CalendarGrid>
    </Calendar>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("calendar for a screen reader", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-07-20T12:00:00Z") });
  });
  afterEach(async () => {
    await act(() => virtual.stop());
    vi.useRealTimers();
  });

  it("reads the month, the named grid, its weekdays and which day is selected or today", async () => {
    await start();
    const spoken = await read(230);
    expect(spoken).toContain("button, Previous month");
    expect(spoken).toContain("July 2026");
    expect(spoken).toContain("button, Next month");
    expect(spoken).toContain("grid, July 2026");
    expect(spoken).toContain("columnheader, Sunday");
    expect(spoken).toContain("gridcell, 14, selected");
    expect(spoken).toContain("button, Monday, July 20, 2026, current date");
    expect(spoken).toContain("button, Tuesday, July 21, 2026");
  });

  it("says each day's full date as arrows move, and the new month when they cross it", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Tuesday, July 14, 2026, pressed");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Tuesday, July 21, 2026");
    await user.keyboard("{PageDown}");
    expect(await virtual.spokenPhraseLog()).toContain("polite: August 2026");
  });

  it("says the month a header button moves to", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: June 2026");
  });

  it("says a day is out of bounds, and moves to a day when Previous month runs out", async () => {
    const { user } = await start({ min: "2026-06-10" });
    await user.tab();
    await user.keyboard("{Enter}");
    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      "button, Sunday, June 14, 2026",
      "polite: June 2026",
    ]);
    expect(await read(300)).toContain("button, Monday, June 1, 2026, disabled");
  });

  it("moves to a day when Next month runs out", async () => {
    const { user } = await start({ max: "2026-08-20" });
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Next month");
    await user.keyboard("{Enter}");
    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      "button, Friday, August 14, 2026",
      "polite: August 2026",
    ]);
  });

  it("changes no context on focus, and no letter acts outside the calendar", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.keyboard("t ");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Previous month");
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Tuesday, July 14, 2026, pressed");
    expect(getByRole("grid", { name: "July 2026" })).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says the focused selected day is pressed, and only that day", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Tuesday, July 14, 2026, pressed");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Wednesday, July 15, 2026");
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Wednesday, July 15, 2026, pressed");
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Tuesday, July 14, 2026");
  });
});
