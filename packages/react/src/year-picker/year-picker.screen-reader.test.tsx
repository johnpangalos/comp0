import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Description, FieldError, Label } from "../field/index.js";
import {
  YearPicker,
  YearPickerGrid,
  YearPickerHeader,
  YearPickerNext,
  YearPickerPopover,
  YearPickerPrevious,
  YearPickerTrigger,
} from "./index.js";

async function start(props: { invalid?: boolean; disabled?: boolean; max?: string } = {}) {
  const view = setup(
    <YearPicker as="div" name="year" defaultValue="2026" locale="en-US" {...props}>
      <Label>Graduation year</Label>
      <YearPickerTrigger />
      <Description>Browse twelve years at a time.</Description>
      <FieldError>Choose another year.</FieldError>
      <YearPickerPopover>
        <YearPickerPrevious>
          <span aria-hidden="true">‹</span>
        </YearPickerPrevious>
        <YearPickerHeader />
        <YearPickerNext>
          <span aria-hidden="true">›</span>
        </YearPickerNext>
        <YearPickerGrid />
      </YearPickerPopover>
    </YearPicker>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

function trigger(year: string) {
  return `button, Graduation year ${year}, Browse twelve years at a time., 1 control, not expanded, has popup dialog`;
}

describe("year picker for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, the year, the description and that it is closed", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(trigger("2026"));
    expect((await read(8)).join("\n")).not.toMatch(/dialog, Choose year|grid|Previous/);
  });

  it("says the dialog, the focused year, each move and the new page", async () => {
    const { user } = await start();
    await user.tab();
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toEqual([
      "dialog, Choose year",
      "button, 2026, current date, pressed",
    ]);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, 2027");
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("{PageDown}");
    expect(await virtual.spokenPhraseLog()).toEqual(["button, 2039", "polite: 2029 – 2040"]);
  });

  it("reads the step buttons, the grid and which years are selected", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    const spoken = await read(80);
    expect(spoken).toContain("button, Previous 12 years");
    expect(spoken).toContain("button, Next 12 years");
    expect(spoken).toContain("grid, 2017 – 2028");
    expect(spoken).toContain("gridcell, 2026, selected");
    expect(spoken).toContain("gridcell, 2027, not selected");
  });

  it("says the new year on the closed trigger after a choice", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowRight}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(trigger("2027"));
  });

  it("keeps the year on the trigger after Escape", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowRight}{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe(trigger("2026"));
  });

  it("says a step past the limit is disabled", async () => {
    const { user } = await start({ max: "2027" });
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await read(20)).toContain("button, Next 12 years, disabled");
  });

  it("reads the error with the trigger when invalid", async () => {
    const { user } = await start({ invalid: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Graduation year 2026, Browse twelve years at a time. Choose another year., 1 control, not expanded, has popup dialog",
    );
  });

  it("says the trigger is disabled", async () => {
    await start({ disabled: true });
    expect(await read(3)).toContain(
      "button, Graduation year 2026, Browse twelve years at a time., 1 control, disabled, not expanded, has popup dialog",
    );
  });

  it("says the focused selected year is pressed, and only that year", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, 2026, current date, pressed");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, 2027");
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, 2027, pressed");
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, 2026, current date");
  });
});
