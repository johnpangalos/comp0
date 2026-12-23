import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import { TextField } from "../text-field/TextField.js";
import { ColorField } from "./index.js";

async function start(invalid = false) {
  const view = setup(
    <TextField as="div" defaultValue="#0d9488" invalid={invalid}>
      <Label>Accent color</Label>
      <ColorField name="accent" />
      <Description>Hex sRGB only.</Description>
      <FieldError>Too light.</FieldError>
    </TextField>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

// The virtual reader has no role for a native color input, so it says no role or invalid
// state; color-field.wcag.browser.test.tsx checks the latter.
describe("color field for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, value and description on focus, and no hidden error", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("Accent color, #0d9488, Hex sRGB only.");
  });

  it("says the error with the description of an invalid color", async () => {
    const { user } = await start(true);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "Accent color, #0d9488, Hex sRGB only. Too light.",
    );
  });
});
