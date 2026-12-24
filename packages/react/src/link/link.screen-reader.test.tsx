import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Link } from "./index.js";

function Guide() {
  const [followed, setFollowed] = useState(false);
  return (
    <>
      <Link
        href="#link-example"
        onClick={(event) => {
          event.preventDefault();
          setFollowed(true);
        }}
      >
        {followed ? "Thanks for following" : "Read the guide"}
      </Link>
      <Link href="#pricing" disabled>
        Pricing
      </Link>
      <Link as="span">Open panel</Link>
    </>
  );
}

async function start() {
  const view = setup(<Guide />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("link for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each link's name, and that a disabled one is disabled", async () => {
    await start();
    for (let step = 0; step < 8; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("link, Read the guide");
    expect(spoken).toContain("link, Pricing, disabled");
    expect(spoken).toContain("link, Open panel");
  });

  it("says the link the keyboard reaches, one that is not an anchor included", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Read the guide");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Open panel");
  });
});
