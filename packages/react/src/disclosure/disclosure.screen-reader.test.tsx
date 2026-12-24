import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Disclosure, DisclosurePanel, DisclosureTrigger } from "./index.js";

// The virtual reader has no role for <summary>, and jsdom does not hide a closed panel:
// disclosure.apg.browser.test.tsx checks the expanded state and the hidden content.
async function start() {
  const view = setup(
    <Disclosure>
      <DisclosureTrigger>
        What is included?
        <svg aria-hidden="true" />
      </DisclosureTrigger>
      <DisclosurePanel>Source files and email support.</DisclosurePanel>
    </Disclosure>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("disclosure for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the trigger's name, without its icon, and that it controls the panel", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("What is included?, 1 control");
  });

  it("reads the trigger and then the opened panel", async () => {
    const { user, getByText } = await start();
    await user.click(getByText("What is included?"));
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.next());
    await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain("Source files and email support.");
  });
});
