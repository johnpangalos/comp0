import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description, FieldError, Legend, Radio, RadioGroup } from "../index.js";

// The docs example without its `name`: the virtual reader counts the fieldset that carries the
// same name among the radios and reports "position 0, set size 1", which browsers do not.
const shipping = (
  <RadioGroup defaultValue="standard" aria-label="Shipping method">
    <Radio value="standard">Standard</Radio>
    <Radio value="express">Express</Radio>
  </RadioGroup>
);

async function start(ui = shipping) {
  const view = setup(ui);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("radio group for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the group and then the checked radio with its position", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.spokenPhraseLog()).toEqual([
      "radiogroup, Shipping method",
      "radio, Standard, checked, position 1, set size 2",
    ]);
  });

  // The virtual reader reads "checked" from the attribute, which choosing a radio does not change,
  // so the new state is read from the control itself.
  it("says the radio an arrow key moves to, which is then the checked one", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toContain("radio, Express,");
    expect(await virtual.lastSpokenPhrase()).toContain("position 2, set size 2");
    expect((getByRole("radio", { name: "Express" }) as HTMLInputElement).checked).toBe(true);
  });

  it("checks nothing and submits nothing when a radio receives focus", async () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    document.addEventListener("submit", onSubmit);
    const { user } = await start(
      <form>
        <RadioGroup aria-label="Shipping method" onChange={onChange}>
          <Radio value="standard">Standard</Radio>
          <Radio value="express">Express</Radio>
        </RadioGroup>
        <button type="submit">Order</button>
      </form>,
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "radio, Standard, not checked, position 1, set size 2",
    );
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith("standard");
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says the group's label, description, error, and that it is required and invalid", async () => {
    const { user } = await start(
      <RadioGroup invalid required>
        <Legend>Shipping method</Legend>
        <Description>Pick one.</Description>
        <Radio value="standard">Standard</Radio>
        <Radio disabled value="express">
          Express
        </Radio>
        <FieldError>Choose a method.</FieldError>
      </RadioGroup>,
    );
    await user.tab();
    expect(await virtual.spokenPhraseLog()).toEqual([
      "radiogroup, Shipping method, Pick one. Choose a method., invalid, required",
      "radio, Standard, not checked, position 1, set size 2",
    ]);
    const spoken = await read(3);
    expect(spoken).toContain("radio, Express, not checked, disabled, position 2, set size 2");
  });
});
