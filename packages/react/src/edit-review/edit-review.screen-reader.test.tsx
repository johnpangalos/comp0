import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  applyEdit,
  diffEdits,
  EditReview,
  EditReviewAccept,
  EditReviewChange,
  EditReviewItem,
  EditReviewPassage,
  EditReviewReject,
} from "./index.js";

const before = "We left at six. The rain was cold.";
const after = "We sailed at six. The fog was cold.";

function Fixture() {
  const [draft, setDraft] = useState(() => ({ text: before, edits: diffEdits(before, after) }));
  return (
    <EditReview
      text={draft.text}
      edits={draft.edits}
      onAccept={(value) =>
        setDraft(({ text, edits }) => {
          const next = applyEdit(text, edits, value);
          return { text: next.text, edits: [...next.edits] };
        })
      }
      onReject={(value) =>
        setDraft(({ text, edits }) => ({ text, edits: edits.filter((e) => e.value !== value) }))
      }
    >
      <EditReviewPassage />
      {draft.edits.map((edit) => (
        <EditReviewItem
          key={edit.value}
          value={edit.value}
          aria-label={`Replace ${edit.anchor.exact} with ${edit.replacement}`}
        >
          <EditReviewChange />
          <EditReviewReject>Keep</EditReviewReject>
          <EditReviewAccept>Accept</EditReviewAccept>
        </EditReviewItem>
      ))}
    </EditReview>
  );
}

async function start() {
  const view = setup(<Fixture />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read() {
  await act(() => virtual.clearSpokenPhraseLog());
  for (let step = 0; step < 60; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()) === "end of document") break;
  }
  return virtual.spokenPhraseLog();
}

describe("edit review for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the text with its deletions and insertions, then each change by name", async () => {
    await start();
    const spoken = await read();
    expect(spoken.slice(0, 7)).toEqual([
      "We",
      "deletion",
      "left",
      "end of deletion",
      "insertion",
      "sailed",
      "end of insertion",
    ]);
    expect(spoken).toContain("end of group, Text under review");
    expect(spoken).toContain("group, Replace left with sailed");
    expect(spoken).toContain("group, Replace rain with fog");
  });

  it("says which change each button decides, and the next one after a decision", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Keep, left sailed");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Accept, left sailed");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Accept, rain fog");
  });

  it("says where focus went after the last decision", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("group, Text under review");
    const spoken = await read();
    expect(spoken).not.toContain("button, Accept, rain fog");
    expect(spoken).not.toContain("deletion");
  });
});
