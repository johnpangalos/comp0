import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  Discussion,
  DiscussionComment,
  DiscussionList,
  DiscussionReopen,
  DiscussionReplies,
  DiscussionResolve,
  DiscussionTrigger,
  type DiscussionProps,
} from "./index.js";

function Thread({ name, ...props }: DiscussionProps & { name: string }) {
  return (
    <Discussion aria-label={name} {...props}>
      <DiscussionComment>First comment</DiscussionComment>
      <DiscussionTrigger>Replies</DiscussionTrigger>
      <DiscussionReplies>
        <textarea aria-label={`Reply to ${name}`} />
        <DiscussionResolve>Resolve</DiscussionResolve>
      </DiscussionReplies>
      <DiscussionReopen>Reopen</DiscussionReopen>
    </Discussion>
  );
}

describe("discussion composition", () => {
  it("folds the replies and keeps a draft", async () => {
    const { getByRole, getByLabelText, user } = setup(<Thread name="wind" />);
    const trigger = getByRole("button", { name: "Replies" });
    const draft = getByLabelText("Reply to wind") as HTMLTextAreaElement;
    await user.type(draft, "Agreed");
    await user.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(trigger.getAttribute("aria-controls")!)?.hidden).toBe(true);
    await user.click(trigger);
    expect(draft.value).toBe("Agreed");
  });

  it("hands focus between Resolve and Reopen", async () => {
    const onResolvedChange = vi.fn();
    const { getByRole, user } = setup(<Thread name="wind" onResolvedChange={onResolvedChange} />);
    act(() => getByRole("button", { name: "Resolve" }).focus());
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(getByRole("button", { name: "Reopen" }));
    expect(getByRole("group").hasAttribute("data-open")).toBe(false);
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(getByRole("button", { name: "Resolve" }));
    expect(onResolvedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("starts folded when resolved, and leaves a rejected change alone", async () => {
    const { getByRole, rerender, user } = setup(<Thread name="wind" defaultResolved />);
    expect(getByRole("group").hasAttribute("data-open")).toBe(false);
    rerender(<Thread key="controlled" name="wind" resolved={false} />);
    await user.click(getByRole("button", { name: "Resolve" }));
    expect(getByRole("group").hasAttribute("data-resolved")).toBe(false);
  });

  it("moves to the next discussion when the focused one leaves, then to the list", async () => {
    function Host() {
      const [names, setNames] = useState(["wind", "copper"]);
      return (
        <DiscussionList aria-label="Comments">
          {names.map((name) => (
            <Thread
              key={name}
              name={name}
              onResolvedChange={() => setNames((all) => all.filter((other) => other !== name))}
            />
          ))}
        </DiscussionList>
      );
    }
    const { getByRole, getAllByRole, user } = setup(<Host />);
    act(() => getAllByRole("button", { name: "Resolve" })[0]!.focus());
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(getByRole("group", { name: "copper" }));
    await user.click(getByRole("button", { name: "Resolve" }));
    expect(document.activeElement).toBe(getByRole("group", { name: "Comments" }));
  });
});
