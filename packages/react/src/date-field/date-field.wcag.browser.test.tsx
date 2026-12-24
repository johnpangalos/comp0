import { act, type FormEvent } from "react";
import { userEvent } from "vitest/browser";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { render } from "../../test/render.js";
import { DateField, FieldError, Label, TextField, TimeField } from "../index.js";

function renderInForm(invalid = false) {
  const submit = vi.fn((event: FormEvent) => event.preventDefault());
  const view = render(
    <form onSubmit={submit}>
      <TextField as="div" invalid={invalid}>
        <Label>Departure date</Label>
        <DateField name="departure" />
        <FieldError>Choose a departure date</FieldError>
      </TextField>
      <TextField as="div" invalid={invalid}>
        <Label>Pickup time</Label>
        <TimeField name="pickup" />
        <FieldError>Choose a pickup time</FieldError>
      </TextField>
    </form>,
  );
  const date = view.container.querySelector<HTMLInputElement>("[data-comp0='date-field']")!;
  const time = view.container.querySelector<HTMLInputElement>("[data-comp0='time-field']")!;
  return { ...view, submit, date, time };
}

describe("date and time field WCAG", () => {
  it("changes no context when an input receives focus", async () => {
    const { submit, date, time } = renderInForm();
    await act(async () => date.focus());
    expect(document.activeElement).toBe(date);
    await act(async () => time.focus());
    expect(document.activeElement).toBe(time);
    expect(submit).not.toHaveBeenCalled();
  });

  it("changes no context when a value is typed", async () => {
    const { submit, date, time } = renderInForm();
    await act(async () => date.focus());
    await act(async () => userEvent.keyboard("07152026"));
    expect(date.value).not.toBe("");
    expect(date.matches(":focus")).toBe(true);
    await act(async () => time.focus());
    await act(async () => userEvent.keyboard("0915a"));
    expect(time.value).not.toBe("");
    expect(time.matches(":focus")).toBe(true);
    expect(submit).not.toHaveBeenCalled();
  });

  it("marks each invalid input and describes it with its error", async () => {
    const { date, time } = renderInForm(true);
    for (const [input, message] of [
      [date, "Choose a departure date"],
      [time, "Choose a pickup time"],
    ] as const) {
      expect(input.getAttribute("aria-invalid")).toBe("true");
      const id = input.getAttribute("aria-describedby")!;
      expect(document.getElementById(id)!.textContent).toBe(message);
    }
    await expectNoAxeViolations(document.body, "invalid date and time fields");
  });
});
