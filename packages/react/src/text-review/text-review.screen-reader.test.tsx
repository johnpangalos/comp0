import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  TextReview,
  TextReviewAdd,
  TextReviewComment,
  TextReviewPassage,
  TextReviewSelection,
  type TextReviewAnnotation,
} from "./index.js";

const text = "We sailed at six, just as the wind turned west.";
const exact = "the wind turned west";
const at = text.indexOf(exact);
const wind: TextReviewAnnotation = {
  value: "wind",
  anchor: { start: at, end: at + exact.length, exact, prefix: text.slice(0, at), suffix: "." },
};

function Example() {
  const [notes, setNotes] = useState([wind]);
  const [selected, setSelected] = useState("");
  return (
    <TextReview
      annotations={notes}
      value={selected}
      onChange={setSelected}
      onCreate={(anchor) => {
        setNotes((all) => [...all, { value: "new", anchor }]);
        setSelected("new");
      }}
    >
      <TextReviewPassage as="p">{text}</TextReviewPassage>
      <TextReviewAdd>Comment on selection</TextReviewAdd>
      <label htmlFor="selection">Hold Shift and press the arrow keys</label>
      <TextReviewSelection id="selection" />
      <ul aria-label="Comments">
        {notes.map((note) => (
          <li key={note.value}>
            <TextReviewComment value={note.value}>{note.anchor.exact}</TextReviewComment>
          </li>
        ))}
      </ul>
    </TextReview>
  );
}

async function start() {
  const view = setup(<Example />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function select(view: Awaited<ReturnType<typeof start>>) {
  const area = view.getByRole("textbox");
  await view.user.pointer([
    { target: area, offset: 0, keys: "[MouseLeft>]" },
    { offset: 9 },
    { keys: "[/MouseLeft]" },
  ]);
}

describe("text review for a screen reader", () => {
  beforeEach(() => {
    // jsdom has no layout: selecting a comment scrolls to its passage.
    Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  });

  afterEach(async () => {
    await act(() => virtual.stop());
    Reflect.deleteProperty(Range.prototype, "getClientRects");
  });

  it("reads the passage, the unavailable button, the labelled selection box and the comments", async () => {
    await start();
    for (let step = 0; step < 14; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    for (const phrase of [
      "paragraph",
      text,
      "button, Comment on selection, disabled",
      "textbox, Hold Shift and press the arrow keys, read only",
      "list, Comments",
      "button, the wind turned west, not pressed",
    ]) {
      expect(spoken).toContain(phrase);
    }
  });

  it("says a comment is pressed once it is the selected one", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: exact }));
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, the wind turned west, pressed");
  });

  it("says the button is available once text is selected", async () => {
    const view = await start();
    await select(view);
    await view.user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Comment on selection");
  });

  it("keeps focus on the button after adding and says it is unavailable again", async () => {
    const view = await start();
    await select(view);
    await view.user.tab({ shift: true });
    await view.user.keyboard("{Enter}");
    expect(document.activeElement?.textContent).toBe("Comment on selection");
    await view.user.tab({ shift: true });
    await view.user.tab();
    expect(await virtual.lastSpokenPhrase()).not.toContain("disabled");
    await view.user.tab();
    await view.user.tab();
    await view.user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, We sailed, pressed");
  });
});
