import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ToggleButton } from "../toggle-button/ToggleButton.js";
import { ToggleButtonGroup } from "../toggle-button/ToggleButtonGroup.js";
import { Toolbar } from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start() {
  const view = setup(
    <Toolbar aria-label="Text formatting">
      <ToggleButtonGroup aria-label="Text style" defaultValue={["bold"]} type="multiple">
        <ToggleButton aria-label="Bold" value="bold">
          <svg aria-hidden="true" />
        </ToggleButton>
        <ToggleButton aria-label="Italic" value="italic">
          <svg aria-hidden="true" />
        </ToggleButton>
      </ToggleButtonGroup>
      <span aria-hidden="true">|</span>
      <ToggleButtonGroup aria-label="Alignment" defaultValue="left" type="single">
        <ToggleButton value="left">Left</ToggleButton>
        <ToggleButton value="center">Center</ToggleButton>
      </ToggleButtonGroup>
    </Toolbar>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

// The reader adds a button's value after its name, which real screen readers leave out.
describe("toolbar for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the toolbar, its groups and each button's state, without the divider", async () => {
    await start();
    const spoken = await read(16);
    expect(spoken).toContain("toolbar, Text formatting, orientated horizontally");
    expect(spoken).toContain("group, Text style");
    expect(spoken).toContain("button, Bold, bold, pressed");
    expect(spoken).toContain("button, Italic, italic, not pressed");
    expect(spoken).toContain("group, Alignment");
    expect(spoken).toContain("button, Left, left, pressed");
    expect(spoken).not.toContain("|");
  });

  it("says each button the arrows reach, and the state a press changes", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Bold, bold, pressed");
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Center, center, not pressed");
    await user.keyboard("{Enter}");
    const spoken = await read(16);
    expect(spoken).toContain("button, Center, center, pressed");
    expect(spoken).toContain("button, Left, left, not pressed");
  });
});
