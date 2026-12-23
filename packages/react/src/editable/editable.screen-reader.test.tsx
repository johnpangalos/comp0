import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Editable, EditableInput, EditableView } from "./index.js";

async function start() {
  const view = setup(
    <Editable as="div" defaultValue="Untitled document">
      <EditableView />
      <EditableInput aria-label="Document title" name="title" />
    </Editable>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("editable for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the value as a button and nothing of the hidden input", async () => {
    await start();
    for (let step = 0; step < 3; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("button, Untitled document");
    expect(spoken.join()).not.toContain("textbox");
  });

  it("says the named text box with its value, and the new value after Enter", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Untitled document");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Document title, Untitled document");
    await user.keyboard("Plan{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Plan");
  });

  it("says the old value again after Escape", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("Plan{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Untitled document");
  });
});
