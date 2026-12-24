import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description, Label } from "../index.js";
import {
  WeekPicker,
  WeekPickerGrid,
  WeekPickerHeader,
  WeekPickerNext,
  WeekPickerPopover,
  WeekPickerPrevious,
  WeekPickerTrigger,
} from "./index.js";

const closed =
  "button, Delivery week W28 · Jul 6 – 12, 2026, Weeks start on Monday., 1 control, not expanded, has popup dialog";

async function start() {
  const view = setup(
    <WeekPicker as="div" defaultValue="2026-W28" locale="en-US">
      <Label>Delivery week</Label>
      <WeekPickerTrigger />
      <Description>Weeks start on Monday.</Description>
      <WeekPickerPopover>
        <WeekPickerPrevious />
        <WeekPickerHeader />
        <WeekPickerNext />
        <WeekPickerGrid />
      </WeekPickerPopover>
    </WeekPicker>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("week picker for a screen reader", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-07-22T12:00:00Z") });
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
    expect(spoken).not.toContain("dialog, Choose week");
    expect(spoken).not.toContain("grid, July 2026");
  });

  it("opens onto the selected week and reads each week's state and this one", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      "dialog, Choose week",
      "button, W28 · Jul 6 – 12, 2026, pressed",
    ]);
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, W29 · Jul 13 – 19, 2026");
    const spoken = await read(150);
    expect(spoken).toContain("grid, July 2026");
    expect(spoken).toContain("gridcell, W28 · Jul 6 – 12, 2026, selected");
    expect(spoken).toContain("button, W30 · Jul 20 – 26, 2026, current date");
  });

  it("says the month a step button moves to", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Next month");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Previous month");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: June 2026");
  });

  it("says the new value on the closed trigger after a week is chosen", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      closed.replace("W28 · Jul 6 – 12", "W29 · Jul 13 – 19"),
    );
  });

  it("says the focused selected week is pressed, and only that week", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, W28 · Jul 6 – 12, 2026, pressed");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, W29 · Jul 13 – 19, 2026");
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, W29 · Jul 13 – 19, 2026, pressed");
    await user.keyboard("{ArrowUp}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, W28 · Jul 6 – 12, 2026");
  });
});
