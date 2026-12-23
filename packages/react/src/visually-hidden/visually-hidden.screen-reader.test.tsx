import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { VisuallyHidden } from "./index.js";

async function start() {
  const view = setup(
    <>
      <button type="button">
        Notifications <VisuallyHidden>(3 unread)</VisuallyHidden>
      </button>
      <VisuallyHidden focusable>
        <a href="#main">Skip to results</a>
      </VisuallyHidden>
    </>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("visually hidden content for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("is part of the name of the button that holds it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Notifications (3 unread)");
  });

  it("keeps a focusable link reachable and named", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Skip to results");
  });
});
