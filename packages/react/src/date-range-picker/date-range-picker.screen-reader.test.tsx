import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  CalendarHeader,
  CalendarNextButton,
  CalendarPreviousButton,
  Description,
  FieldError,
  Label,
  RangeCalendar,
  RangeCalendarGrid,
} from "../index.js";
import {
  DateRangePicker,
  DateRangePickerEndField,
  DateRangePickerPopover,
  DateRangePickerStartField,
  DateRangePickerTrigger,
} from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
const help = "Two nights minimum.";
const error = "Check-out must be on or after check-in.";
const closed = `button, Choose dates, ${help}, 1 control, not expanded, has popup dialog`;

function Stay({ end }: { end: string }) {
  const [value, setValue] = useState<[string, string]>(["2026-07-14", end]);
  const invalid = Boolean(value[0] && value[1] && value[0] > value[1]);
  return (
    <form>
      <DateRangePicker as="div" name="stay" value={value} onChange={setValue} invalid={invalid}>
        <Label>Stay dates</Label>
        <DateRangePickerStartField aria-label="Check-in" />
        <DateRangePickerEndField aria-label="Check-out" />
        <DateRangePickerTrigger />
        <Description>{help}</Description>
        <FieldError>{error}</FieldError>
        <DateRangePickerPopover>
          <RangeCalendar locale="en-US">
            <CalendarPreviousButton />
            <CalendarHeader />
            <CalendarNextButton />
            <RangeCalendarGrid />
          </RangeCalendar>
        </DateRangePickerPopover>
      </DateRangePicker>
    </form>
  );
}

async function start(end = "2026-07-18") {
  const view = setup(<Stay end={end} />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("date range picker for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("names both fields and the closed trigger with the description, opening nothing", async () => {
    const { user } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(`Check-in, 2026-07-14, ${help}`);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(`Check-out, 2026-07-18, ${help}`);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    const spoken = await read(30);
    expect(spoken).not.toContain("dialog, Calendar");
    expect(spoken).not.toContain("grid, July 2026, multi-selectable");
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("keeps focus and the closed calendar while a date is typed", async () => {
    const { user, getByLabelText } = await start();
    document.addEventListener("submit", onSubmit);
    const checkOut = getByLabelText("Check-out");
    await user.clear(checkOut);
    await user.type(checkOut, "2026-07-20");
    expect(document.activeElement).toBe(checkOut);
    expect(onSubmit).not.toHaveBeenCalled();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    document.removeEventListener("submit", onSubmit);
  });

  it("describes a reversed range with its error on the field that is invalid", async () => {
    const { user, getByLabelText } = await start("2026-07-10");
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(`Check-out, 2026-07-10, ${help} ${error}`);
    expect(getByLabelText("Check-out").getAttribute("aria-invalid")).toBe("true");
  });

  it("opens onto the end date and returns to the trigger once a new range is picked", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      "dialog, Calendar",
      "button, Saturday, July 18, 2026, pressed",
    ]);
    await user.keyboard("{ArrowRight}{Enter}{ArrowRight}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe(`Check-out, 2026-07-20, ${help}`);
  });
});
