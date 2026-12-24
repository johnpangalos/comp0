import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Button } from "../index.js";
import { KeybindingHint } from "./index.js";

async function start(ui: React.ReactElement) {
  const view = setup(ui);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("keybinding hint for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the keys once, in words, as part of the button that shows them", async () => {
    const { user } = await start(
      <Button aria-keyshortcuts="Control+K Meta+K">
        Search commands <KeybindingHint keys="Mod+K" />
      </Button>,
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Search commands Control plus K, key shortcuts Control+K Meta+K",
    );
  });

  it("says a standalone hint's chords, and none of the key caps", async () => {
    await start(<KeybindingHint keys="Mod+Shift+P g" />);
    await act(() => virtual.next());
    expect(await virtual.lastSpokenPhrase()).toBe("image, Control plus Shift plus P, then g");
    await act(() => virtual.next());
    const spoken = (await virtual.spokenPhraseLog()).join();
    expect(spoken).not.toContain("Ctrl");
    expect(spoken).not.toContain("+");
  });
});
