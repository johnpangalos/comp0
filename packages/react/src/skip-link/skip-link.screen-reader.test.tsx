import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { SkipLink } from "./index.js";

async function start() {
  const view = setup(
    <>
      <SkipLink href="#skip-link-main">Skip to main content</SkipLink>
      <nav aria-label="Example">
        <a href="#skip-link-home">Home</a>
      </nav>
      <main id="skip-link-main" tabIndex={-1}>
        Main content starts here.
      </main>
    </>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("skip link for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the link's name as the first stop", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Skip to main content");
  });

  it("is read while visually hidden, ahead of the navigation it skips", async () => {
    await start();
    for (let step = 0; step < 4; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken.indexOf("link, Skip to main content")).toBeGreaterThanOrEqual(0);
    expect(spoken.indexOf("link, Skip to main content")).toBeLessThan(
      spoken.indexOf("navigation, Example"),
    );
  });
});
