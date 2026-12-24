import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Preview, PreviewContent, PreviewTrigger } from "./index.js";

async function start() {
  const view = setup(
    <Preview>
      <PreviewTrigger href="https://example.com/pkg">@comp0/react on npm</PreviewTrigger>
      <PreviewContent>
        <p>Headless React components</p>
      </PreviewContent>
    </Preview>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read() {
  await act(() => virtual.clearSpokenPhraseLog());
  for (let step = 0; step < 12; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()) === "end of document") break;
  }
  return virtual.spokenPhraseLog();
}

describe("preview for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says a closed link is not expanded and reads nothing of the card", async () => {
    await start();
    expect([...new Set(await read())]).toEqual(["link, @comp0/react on npm, not expanded"]);
  });

  it("says the link expanded when focus lands on it, and reads the card after it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, @comp0/react on npm, 1 control, expanded");
    expect(await read()).toContain("Headless React components");
  });

  it("is collapsed again after Escape, with the card gone", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Escape}");
    const spoken = await read();
    expect(spoken).toContain("link, @comp0/react on npm, not expanded");
    expect(spoken).not.toContain("Headless React components");
  });
});
