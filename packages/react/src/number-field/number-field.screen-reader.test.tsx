import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start(invalid = false) {
  const view = setup(
    <form>
      <NumberField defaultValue={2} invalid={invalid} max={3} min={1} name="tickets" required>
        <Label>Tickets</Label>
        <NumberFieldInput />
        <NumberFieldIncrement aria-label="Increase tickets">
          <svg aria-hidden="true" />
        </NumberFieldIncrement>
        <NumberFieldDecrement aria-label="Decrease tickets">
          <svg aria-hidden="true" />
        </NumberFieldDecrement>
        <Description>Up to three.</Description>
        <FieldError>Too many.</FieldError>
      </NumberField>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("number field for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, value, description and limits, and submits nothing on focus", async () => {
    const { user } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "spinbutton, Tickets, 2, Up to three., required, max value 3, min value 1",
    );
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says an invalid field is invalid, with the error", async () => {
    const { user } = await start(true);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "spinbutton, Tickets, 2, Up to three. Too many., invalid, required, max value 3, min value 1",
    );
  });

  it("announces the new value after a step button, and when a button runs out", async () => {
    const { user, getByRole } = await start();
    await virtual.clearSpokenPhraseLog();
    await user.click(getByRole("button", { name: "Increase tickets" }));
    expect(await virtual.spokenPhraseLog()).toEqual([
      "button, Increase tickets, 1 control, disabled",
      "polite: 3",
    ]);
    await virtual.clearSpokenPhraseLog();
    await user.click(getByRole("button", { name: "Decrease tickets" }));
    expect(await virtual.spokenPhraseLog()).toContain("polite: 2");
  });

  it("submits nothing while a number is typed", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.clear(getByRole("spinbutton"));
    await user.type(getByRole("spinbutton"), "3");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toContain("spinbutton, Tickets, 3");
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });
});
