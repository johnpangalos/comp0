import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  LiveCursor,
  LiveCursors,
  LiveCursorsFollow,
  LiveCursorsText,
  LiveSelection,
} from "./index.js";

const text = "We sailed at six. By the time the lighthouse came on, the bay was copper.";
const exact = "the lighthouse came on";
const start = text.indexOf(exact);
const anchor = {
  start,
  end: start + exact.length,
  exact,
  prefix: text.slice(start - 16, start),
  suffix: text.slice(start + exact.length, start + exact.length + 16),
};

async function read() {
  const view = setup(
    <LiveCursors aria-label="Shared page">
      <LiveCursorsText>{text}</LiveCursorsText>
      <LiveSelection value="maya" anchor={anchor} />
      <LiveCursor value="jon" x={0.2} y={0.5}>
        Jon
      </LiveCursor>
      <LiveCursorsFollow value="maya">Go to Maya</LiveCursorsFollow>
      <LiveCursorsFollow value="jon">Go to Jon</LiveCursorsFollow>
    </LiveCursors>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("live cursors for a screen reader", () => {
  beforeEach(() => {
    // jsdom has no layout: following scrolls to the person's text or pointer first.
    Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(async () => {
    await act(() => virtual.stop());
    Reflect.deleteProperty(Range.prototype, "getClientRects");
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("reads the named surface, its text and the follow buttons, but no cursor", async () => {
    await read();
    for (let step = 0; step < 5; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toEqual([
      "group, Shared page",
      text,
      "button, Go to Maya",
      "button, Go to Jon",
      "end of group, Shared page",
      "group, Shared page",
    ]);
  });

  it("starts reading at the person's selected text when following it", async () => {
    const { user, getByRole, container } = await read();
    await user.click(getByRole("button", { name: "Go to Maya" }));
    const passage = container.querySelector("[data-comp0='live-cursors-text']");
    expect(document.activeElement).toBe(passage);
    expect(document.getSelection()?.anchorOffset).toBe(start);
    await act(() => virtual.next());
    expect(await virtual.lastSpokenPhrase()).toBe("button, Go to Jon");
  });

  it("says the surface it lands on when following a pointer", async () => {
    const { user, getByRole } = await read();
    await user.click(getByRole("button", { name: "Go to Jon" }));
    expect(await virtual.lastSpokenPhrase()).toBe("group, Shared page");
  });
});
