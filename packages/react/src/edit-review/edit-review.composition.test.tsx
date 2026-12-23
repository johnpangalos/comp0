import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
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
  type EditReviewProps,
} from "./index.js";

const before = "We left at six. The rain was cold. Nobody spoke.";
const after = "We sailed at six. The fog was cold. Nobody sang.";

function Fixture({ view }: Pick<EditReviewProps, "view">) {
  const [draft, setDraft] = useState(() => ({ text: before, edits: diffEdits(before, after) }));
  return (
    <EditReview
      text={draft.text}
      edits={draft.edits}
      view={view}
      onAccept={(value) =>
        setDraft(({ text, edits }) => {
          const next = applyEdit(text, edits, value);
          return { text: next.text, edits: [...next.edits] };
        })
      }
      onReject={(value) =>
        setDraft(({ text, edits }) => ({
          text,
          edits: edits.filter((edit) => edit.value !== value),
        }))
      }
    >
      <EditReviewPassage data-testid="passage" />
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

describe("edit review composition", () => {
  it("shows changes as deleted and inserted text, or either version alone", () => {
    const { getByTestId, rerender } = setup(<Fixture view="markup" />);
    const passage = getByTestId("passage");
    expect([...passage.querySelectorAll("del")].map((node) => node.textContent)).toEqual([
      "left",
      "rain",
      "spoke",
    ]);
    expect(passage.querySelectorAll("ins")).toHaveLength(3);
    rerender(<Fixture view="original" />);
    expect(passage.textContent).toBe(before);
    rerender(<Fixture view="result" />);
    expect(passage.textContent).toBe(after);
  });

  it("moves to the same button on the next edit, then to the passage", async () => {
    const { getByRole, getAllByRole, getByTestId, user } = setup(<Fixture view={undefined} />);
    act(() => getAllByRole("button", { name: "Accept" })[0]!.focus());
    await user.keyboard("{Enter}");
    const next = getByRole("group", { name: "Replace rain with fog" });
    expect(document.activeElement).toBe(next.querySelector("[data-comp0=edit-review-accept]"));
    expect(next.hasAttribute("data-selected")).toBe(true);

    await user.keyboard("{Enter}{Enter}");
    expect(getByTestId("passage").textContent).toBe(after);
    expect(document.activeElement).toBe(getByTestId("passage"));
  });

  it("goes back to the previous edit after the last one is rejected", async () => {
    const { getByRole, getAllByRole, user } = setup(<Fixture view={undefined} />);
    await user.click(getAllByRole("button", { name: "Keep" })[2]!);
    const previous = getByRole("group", { name: "Replace rain with fog" });
    expect(document.activeElement).toBe(previous.querySelector("[data-comp0=edit-review-reject]"));
  });

  it("selects an edit from its text and from focus", async () => {
    const onChange = vi.fn();
    const edits = diffEdits(before, after);
    const { getByText, getByRole, user } = setup(
      <EditReview text={before} edits={edits} onChange={onChange}>
        <EditReviewPassage />
        <EditReviewItem value="edit-1" aria-label="First">
          <EditReviewAccept>Accept</EditReviewAccept>
        </EditReviewItem>
      </EditReview>,
    );
    await user.click(getByText("fog"));
    expect(onChange).toHaveBeenLastCalledWith("edit-2");
    await user.click(getByRole("button", { name: "Accept" }));
    expect(onChange).toHaveBeenLastCalledWith("edit-1");
  });

  it("only lets an edit whose text is gone be rejected", () => {
    const edits = diffEdits(before, after);
    const { getByRole } = setup(
      <EditReview text="Something else entirely." edits={edits}>
        <EditReviewItem value="edit-1" aria-label="First">
          <EditReviewReject>Keep</EditReviewReject>
          <EditReviewAccept>Accept</EditReviewAccept>
        </EditReviewItem>
      </EditReview>,
    );
    expect(getByRole("group", { name: "First" }).hasAttribute("data-unavailable")).toBe(true);
    expect((getByRole("button", { name: "Accept" }) as HTMLButtonElement).disabled).toBe(true);
    expect((getByRole("button", { name: "Keep" }) as HTMLButtonElement).disabled).toBe(false);
  });
});
