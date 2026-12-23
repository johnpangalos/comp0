import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Separator } from "./index.js";

describe("separator for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says a divider with its orientation and nothing for decoration", async () => {
    const view = setup(
      <div>
        <p>Inbox</p>
        <Separator />
        <span>Archive</span>
        <Separator orientation="vertical" />
        <span>Move</span>
        <Separator orientation="vertical" role="presentation" />
        <span>Trash</span>
        <Separator role="presentation" />
        <span>End</span>
      </div>,
    );
    await act(() => virtual.start({ container: view.container }));
    for (let step = 0; step < 9; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toEqual([
      "paragraph",
      "Inbox",
      "end of paragraph",
      // The reader adds a separator's implicit value range, which only a focusable one has.
      "separator, orientated horizontally, max value 100, min value 0",
      "Archive",
      "separator, orientated vertically, max value 100, min value 0",
      "Move",
      "Trash",
      "End",
      "paragraph",
    ]);
  });
});
