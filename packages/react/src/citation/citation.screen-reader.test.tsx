import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Citation, Citations, Source, Sources } from "./index.js";

afterEach(async () => {
  await act(() => virtual.stop());
});

async function start() {
  // The missing source is deliberate.
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const view = setup(
    <Citations as="div">
      <p>
        Slow
        <Citation value="atlas">1</Citation>, no
        <Citation value="ghost" />.
      </p>
      <Sources aria-label="Sources">
        <Source value="atlas" title="Tea Atlas" href="https://example.com/atlas">
          <span>Atlas Press</span>
          <span aria-hidden="true">1</span>
        </Source>
      </Sources>
    </Citations>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("citations for a screen reader", () => {
  it("names a citation by its source, says a missing one is unknown and lists the sources", async () => {
    await start();
    for (let step = 0; step < 14; step++) await act(() => virtual.next());
    expect((await virtual.spokenPhraseLog()).slice(0, 13)).toEqual([
      "paragraph",
      "Slow",
      "link, Source 1: Tea Atlas",
      "1",
      "end of link, Source 1: Tea Atlas",
      ", no",
      "Unknown source",
      ".",
      "end of paragraph",
      "list, Sources",
      "listitem, level 1, position 1, set size 1",
      "link, Tea Atlas",
      "Atlas Press",
    ]);
  });

  it("says the source's name when focus reaches a citation", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Source 1: Tea Atlas");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Tea Atlas");
  });
});
