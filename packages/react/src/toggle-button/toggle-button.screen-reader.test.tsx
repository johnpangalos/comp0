import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ToggleButton, ToggleButtonGroup } from "./index.js";

async function start() {
  const view = setup(
    <ToggleButtonGroup type="multiple" defaultValue={["bold"]} aria-label="Text style">
      <ToggleButton value="bold">Bold</ToggleButton>
      <ToggleButton value="italic">Italic</ToggleButton>
    </ToggleButtonGroup>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

// The virtual reader also says a button's `value` attribute, which browsers do not expose.
describe("toggle button for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the group by name and each button's pressed state", async () => {
    await start();
    for (let step = 0; step < 4; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("group, Text style");
    expect(spoken).toContain("button, Bold, bold, pressed");
    expect(spoken).toContain("button, Italic, italic, not pressed");
  });

  it("says the new state after Space and Enter", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard(" ");
    // The reader announces no attribute change, so leave the button and come back.
    await user.tab();
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Bold, bold, not pressed");
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Italic, italic, pressed");
  });
});
