import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Calendar,
  CalendarGrid,
  CalendarHeader,
  CalendarNextButton,
  CalendarPreviousButton,
} from "../calendar/index.js";
import { DateField } from "../date-field/index.js";
import { FieldError, Label } from "../field/index.js";
import { DatePicker, DatePickerPopover, DatePickerTrigger } from "./index.js";

async function start({ invalid = false, disabled = false } = {}) {
  const view = setup(
    <DatePicker as="div" defaultValue="2026-07-14" invalid={invalid} disabled={disabled}>
      <Label>Reservation date</Label>
      <DateField />
      <DatePickerTrigger>
        <svg aria-hidden="true" />
      </DatePickerTrigger>
      <FieldError>Pick a later date</FieldError>
      <DatePickerPopover>
        <Calendar locale="en-US">
          <CalendarPreviousButton />
          <CalendarHeader />
          <CalendarNextButton />
          <CalendarGrid />
        </Calendar>
      </DatePickerPopover>
    </DatePicker>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readDocument() {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < 12; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

const closedTrigger = "button, Choose date, 1 control, not expanded, has popup dialog";

describe("date picker for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("names the date input by its label and says the trigger is closed", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("Reservation date, 2026-07-14");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closedTrigger);
  });

  it("reads no part of the closed calendar", async () => {
    await start();
    const spoken = (await readDocument()).join("\n");
    expect(spoken).toContain("Reservation date, 2026-07-14");
    expect(spoken).not.toMatch(/dialog, Calendar|July 2026|grid/);
  });

  it("says the dialog, the focused day, each move and the new month", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toEqual([
      "dialog, Calendar",
      "button, Tuesday, July 14, 2026, pressed",
    ]);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Wednesday, July 15, 2026");
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("{PageDown}");
    expect(await virtual.spokenPhraseLog()).toEqual([
      "button, Saturday, August 15, 2026",
      "polite: August 2026",
    ]);
  });

  it("returns to the closed trigger and reads the chosen date from the input", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowRight}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(closedTrigger);
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("Reservation date, 2026-07-15");
  });

  it("returns to the closed trigger on Escape without changing the date", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowRight}{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe(closedTrigger);
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("Reservation date, 2026-07-14");
  });

  it("reads the error with the input and the trigger when invalid", async () => {
    const { user } = await start({ invalid: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "Reservation date, 2026-07-14, Pick a later date",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Choose date, Pick a later date, 1 control, not expanded, has popup dialog",
    );
  });

  it("says the trigger is disabled", async () => {
    await start({ disabled: true });
    expect(await readDocument()).toContain(
      "button, Choose date, 1 control, disabled, not expanded, has popup dialog",
    );
  });
});
