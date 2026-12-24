import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Button, Description, Input, Label, TextField } from "../index.js";
import { InputAdornment, InputGroup } from "./index.js";

async function start() {
  const view = setup(
    <>
      <TextField as="div">
        <Label>Amount in US dollars</Label>
        <InputGroup>
          <InputAdornment aria-hidden="true">$</InputAdornment>
          <Input name="amount" defaultValue="250.00" />
          <InputAdornment aria-hidden="true">USD</InputAdornment>
        </InputGroup>
      </TextField>
      <TextField as="div" required>
        <Label>Invoice reference</Label>
        <InputGroup>
          <InputAdornment aria-hidden="true">#</InputAdornment>
          <Input name="reference" defaultValue="INV-1042" />
          <Button aria-label="Clear invoice reference">x</Button>
        </InputGroup>
        <Description>Printed on the receipt.</Description>
      </TextField>
    </>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("input group for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each field's label, value, description and state on focus", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Amount in US dollars, 250.00");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Invoice reference, INV-1042, Printed on the receipt., required",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Clear invoice reference");
  });

  it("does not read the decorative adornments", async () => {
    await start();
    for (let step = 0; step < 12; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("textbox, Amount in US dollars, 250.00");
    expect(spoken).not.toContain("$");
    expect(spoken).not.toContain("USD");
  });
});
