import { act, type FormEvent } from "react";
import { userEvent } from "vitest/browser";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { render } from "../../test/render.js";
import {
  Calendar,
  CalendarGrid,
  CalendarHeader,
  DateField,
  DatePicker,
  DatePickerPopover,
  DatePickerTrigger,
  FieldError,
  Label,
} from "../index.js";

function renderInForm(invalid = false) {
  const submit = vi.fn((event: FormEvent) => event.preventDefault());
  const view = render(
    <form onSubmit={submit}>
      <DatePicker as="div" defaultValue="2024-02-15" invalid={invalid}>
        <Label>Trip date</Label>
        <DateField name="trip" />
        <DatePickerTrigger />
        <FieldError>Pick a later date</FieldError>
        <DatePickerPopover>
          <Calendar locale="en-GB">
            <CalendarHeader />
            <CalendarGrid />
          </Calendar>
        </DatePickerPopover>
      </DatePicker>
    </form>,
  );
  const input = view.container.querySelector<HTMLInputElement>("[data-comp0='date-field']")!;
  const trigger = view.container.querySelector<HTMLButtonElement>(
    "[data-comp0='date-picker-trigger']",
  )!;
  return { ...view, submit, input, trigger };
}

describe("date picker WCAG", () => {
  it("opens nothing and submits nothing when a part receives focus", async () => {
    const { submit, input, trigger } = renderInForm();
    await act(async () => input.focus());
    expect(document.activeElement).toBe(input);
    await act(async () => trigger.focus());
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(submit).not.toHaveBeenCalled();
  });

  it("submits nothing when a date is typed or picked", async () => {
    const { submit, input, trigger } = renderInForm();
    await act(async () => input.focus());
    await act(async () => userEvent.keyboard("{Backspace}"));
    expect(input.value).toBe("");
    await act(async () => userEvent.keyboard("05"));
    // The first segment is the month, the day or the year, whichever the machine's locale puts first.
    expect(input.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(input.value).not.toBe("2024-02-15");
    expect(input.matches(":focus")).toBe(true);
    await act(async () => userEvent.click(trigger));
    await act(async () => userEvent.keyboard("{ArrowRight}{Enter}"));
    expect(document.activeElement).toBe(trigger);
    expect(submit).not.toHaveBeenCalled();
  });

  it("marks the input invalid and describes it with the error", async () => {
    const { input, trigger } = renderInForm(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    for (const part of [input, trigger]) {
      const ids = part.getAttribute("aria-describedby")!.split(" ");
      const text = ids.map((id) => document.getElementById(id)!.textContent);
      expect(text).toContain("Pick a later date");
    }
    await expectNoAxeViolations(document.body, "invalid date picker");
  });
});
