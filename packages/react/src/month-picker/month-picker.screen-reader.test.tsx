import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description, Label } from "../index.js";
import {
  MonthPicker,
  MonthPickerGrid,
  MonthPickerHeader,
  MonthPickerNext,
  MonthPickerPopover,
  MonthPickerPrevious,
  MonthPickerTrigger,
} from "./index.js";

const closed =
  "button, Billing month July 2026, Choose a billing month., 1 control, not expanded, has popup dialog";

async function start() {
  const view = setup(
    <MonthPicker as="div" defaultValue="2026-07" locale="en-US">
      <Label>Billing month</Label>
      <MonthPickerTrigger />
      <Description>Choose a billing month.</Description>
      <MonthPickerPopover>
        <MonthPickerPrevious />
        <MonthPickerHeader />
        <MonthPickerNext />
        <MonthPickerGrid />
      </MonthPickerPopover>
    </MonthPicker>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("month picker for a screen reader", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-09-20T12:00:00Z") });
  });
  afterEach(async () => {
    await act(() => virtual.stop());
    vi.useRealTimers();
  });

  it("names the closed trigger with its label, value and description, and reads no grid", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    const spoken = await read(20);
    expect(spoken).not.toContain("dialog, Choose month");
    expect(spoken).not.toContain("grid, 2026");
  });

  it("opens onto the selected month and reads each month's state and today's", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      "dialog, Choose month",
      "button, July 2026, pressed",
    ]);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, August 2026");
    const spoken = await read(150);
    expect(spoken).toContain("grid, 2026");
    expect(spoken).toContain("gridcell, July, selected");
    expect(spoken).toContain("button, September 2026, current date");
  });

  it("says the year a step button moves to", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Next year");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Previous year");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: 2025");
  });

  it("says the new value on the closed trigger after a month is chosen", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowRight}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(closed.replace("July", "August"));
  });

  it("says the focused selected month is pressed, and only that month", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, July 2026, pressed");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, August 2026");
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, August 2026, pressed");
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, July 2026");
  });
});
