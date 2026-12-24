import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/index.js";
import { ToggleButton } from "../toggle-button/index.js";
import {
  ImageReview,
  ImageReviewComment,
  ImageReviewMarker,
  ImageReviewPreview,
  ImageReviewSurface,
  type ImageReviewAnnotation,
} from "./index.js";

function Review({ mode }: { mode: ImageReviewAnnotation["kind"] }) {
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState("");
  return (
    <ImageReview
      as="div"
      value={selected}
      onChange={setSelected}
      mode={adding ? mode : undefined}
      onCreate={() => {}}
    >
      <p id="hint">{adding ? "Press the arrow keys and Enter." : "Select a portrait."}</p>
      <ToggleButton selected={adding} onChange={setAdding}>
        Add comment
      </ToggleButton>
      <ImageReviewSurface aria-label="Landing page design" aria-describedby="hint">
        <img src="/image-review-demo.webp" alt="Landing page for Harbour Lights" />
        <Popover
          open={selected === "headline"}
          onOpenChange={(open) => setSelected(open ? "headline" : "")}
        >
          <ImageReviewMarker
            as={PopoverTrigger}
            value="headline"
            annotation={{ kind: "point", x: 0.6, y: 0.3 }}
            aria-label="Comment by Maya"
          >
            portrait
          </ImageReviewMarker>
          <PopoverContent popover="none" aria-label="Comment by Maya">
            <p>Love this line.</p>
            <input aria-label="Reply" />
          </PopoverContent>
        </Popover>
        <ImageReviewPreview>Draft portrait</ImageReviewPreview>
      </ImageReviewSurface>
      <ul aria-label="Comments">
        <li>
          <ImageReviewComment value="headline">Maya 2h ago</ImageReviewComment>
        </li>
      </ul>
    </ImageReview>
  );
}

async function start(mode: ImageReviewAnnotation["kind"] = "point") {
  const view = setup(<Review mode={mode} />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function heard(action: () => Promise<unknown>) {
  await act(() => virtual.clearSpokenPhraseLog());
  await action();
  return virtual.spokenPhraseLog();
}

async function readOn(steps: number) {
  return heard(async () => {
    for (let step = 0; step < steps; step++) await act(() => virtual.next());
  });
}

describe("image review for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the picture, its marker and the comment list, and nothing closed", async () => {
    await start();
    const spoken = await readOn(16);
    expect(spoken).toContain("group, Landing page design, Select a portrait.");
    expect(spoken).toContain("image, Landing page for Harbour Lights");
    expect(spoken).toContain(
      "button, Comment by Maya, 1 control, not expanded, has popup dialog, not pressed",
    );
    expect(spoken).toContain("list, Comments");
    expect(spoken).toContain("button, Maya 2h ago, not pressed");
    expect(spoken).not.toContain("Love this line.");
    expect(spoken).not.toContain("Draft portrait");
  });

  it("opens a marker's thread and marks the matching comment as pressed", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Comment by Maya, 1 control, not expanded, has popup dialog, not pressed",
    );
    expect(await heard(() => user.keyboard("{Enter}"))).toEqual([
      "dialog, Comment by Maya",
      "textbox, Reply",
    ]);
    expect(await heard(() => user.tab())).toContain("button, Maya 2h ago, pressed");
  });

  it("says where the keyboard cursor is while a point is placed", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await heard(() => user.tab())).toEqual([
      "group, Landing page design, Press the arrow keys and Enter.",
      "polite: Horizontal 50%, vertical 50%.",
    ]);
    expect(await heard(() => user.keyboard("{ArrowRight}"))).toEqual([
      "polite: Horizontal 51%, vertical 50%.",
    ]);
    expect(await heard(() => user.keyboard("{Shift>}{ArrowDown}{/Shift}"))).toEqual([
      "polite: Horizontal 51%, vertical 60%.",
    ]);
  });

  it("says when the first corner of a region is set and when it is dropped", async () => {
    const { user } = await start("region");
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    expect(await heard(() => user.keyboard("{Enter}"))).toEqual([
      "polite: First corner set. Horizontal 50%, vertical 50%.",
    ]);
    expect(await heard(() => user.keyboard("{Escape}"))).toEqual([
      "polite: Horizontal 50%, vertical 50%.",
    ]);
  });
});
