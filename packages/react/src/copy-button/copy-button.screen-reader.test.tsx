import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { CopyButton } from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start(writeText: () => Promise<void>) {
  const view = setup(
    <CopyButton aria-label="Copy install command" value="pnpm add @comp0/react">
      <svg aria-hidden="true" />
    </CopyButton>,
  );
  // userEvent puts its own clipboard in place on setup.
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(writeText);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("copy button for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
    vi.restoreAllMocks();
  });

  it("says the button by its name and no outcome before a copy", async () => {
    const { user } = await start(async () => undefined);
    expect((await read(6)).join()).not.toMatch(/Copied|failed/);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Copy install command");
  });

  it("announces a successful copy", async () => {
    const { user } = await start(async () => undefined);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain("polite: Copied");
  });

  it("announces a refused copy", async () => {
    const { user } = await start(async () => Promise.reject(new Error("denied")));
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain("polite: Copy failed");
  });
});
