import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Legend } from "../index.js";
import { ColorSwatchPicker, ColorSwatchPickerItem } from "./index.js";

async function start() {
  const view = setup(
    <ColorSwatchPicker name="accent" defaultValue="#2563eb">
      <Legend>Accent color</Legend>
      <ColorSwatchPickerItem color="#0f766e" inputProps={{ "aria-label": "Ocean" }} />
      <ColorSwatchPickerItem color="#2563eb" inputProps={{ "aria-label": "Sky" }} />
      <ColorSwatchPickerItem color="#7c3aed" />
    </ColorSwatchPicker>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

// "position 0, set size 1" is the virtual reader's own count of native radios that each sit in
// their own label; the component sets no position, so only name and state are asserted.
describe("color swatch picker for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the group's name and every color by name and state", async () => {
    await start();
    for (let step = 0; step < 6; step++) await act(() => virtual.next());
    const spoken = (await virtual.spokenPhraseLog()).join(" | ");
    expect(spoken).toContain("radiogroup, Accent color");
    expect(spoken).toContain("radio, Ocean, not checked");
    expect(spoken).toContain("radio, Sky, checked");
    expect(spoken).toContain("radio, #7c3aed, not checked");
  });

  it("says the color an arrow key moves to, and checks it", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toContain("radio, Sky, checked");
    await user.keyboard("{ArrowRight}");
    // The virtual reader reads the `checked` attribute, which React leaves as first rendered,
    // so the new state is asserted on the native property a browser exposes.
    expect(await virtual.lastSpokenPhrase()).toContain("radio, #7c3aed,");
    const purple = getByRole("radio", { name: "#7c3aed" }) as HTMLInputElement;
    expect(purple.checked).toBe(true);
  });
});
