import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Input } from "../text-field/Input.js";
import { TextField } from "../text-field/TextField.js";
import { Description, FieldError, Fieldset, Label, Legend, useField } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

function Custom() {
  const { controlProps } = useField();
  return (
    <select {...controlProps}>
      <option>Red</option>
    </select>
  );
}

async function start(ui: React.ReactElement) {
  const view = setup(ui);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readAll() {
  for (let step = 0; step < 20; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

function Email() {
  return (
    <form>
      <TextField validate="native" required>
        <Label>Email</Label>
        <Input type="email" />
        <Description>Work address</Description>
        <FieldError />
      </TextField>
      <button>Send</button>
    </form>
  );
}

function Checked() {
  const [error, setError] = useState("");
  return (
    <TextField invalid={error !== ""}>
      <Label>Name</Label>
      <Input />
      <FieldError forceMount>{error}</FieldError>
      <button type="button" onClick={() => setError("Enter a name")}>
        Check
      </button>
    </TextField>
  );
}

describe("field for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, description and requirement of a control", async () => {
    const { user } = await start(<Email />);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Email, Work address, required");
  });

  it("says a field is invalid and why after a failed submit", async () => {
    const { user } = await start(<Email />);
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    // jsdom's own constraint message.
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Email, Work address Constraints not satisfied, invalid, required",
    );
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("announces an error that arrives in a mounted FieldError", async () => {
    const { user } = await start(<Checked />);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Name");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain("assertive: Enter a name");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Name, Enter a name, invalid");
  });

  it("says a fieldset's legend, description and error, and shows no error while valid", async () => {
    await start(
      <>
        <Fieldset invalid>
          <Legend>Delivery</Legend>
          <Description>Pick one</Description>
          <FieldError>Choose a method</FieldError>
        </Fieldset>
        <Fieldset>
          <Legend>Payment</Legend>
          <FieldError>Choose a card</FieldError>
        </Fieldset>
      </>,
    );
    const spoken = await readAll();
    expect(spoken).toContain("group, Delivery, Pick one Choose a method");
    expect(spoken).toContain("group, Payment");
    expect(spoken.join(" ")).not.toContain("Choose a card");
  });

  it("names and describes a control it does not own through useField", async () => {
    const { user } = await start(
      <TextField required>
        <Label>Color</Label>
        <Custom />
        <Description>Used for tags</Description>
      </TextField>,
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "combobox, Color, Red, Used for tags, has popup listbox, not expanded, required",
    );
  });
});
