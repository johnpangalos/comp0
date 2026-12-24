import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Composer } from "../composer/Composer.js";
import { ComposerInput } from "../composer/ComposerInput.js";
import { ComposerSend } from "../composer/ComposerSend.js";
import {
  Discussion,
  DiscussionComment,
  DiscussionList,
  DiscussionReopen,
  DiscussionReplies,
  DiscussionResolve,
  DiscussionTrigger,
} from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start() {
  const view = setup(
    <DiscussionList aria-label="Comments">
      <Discussion aria-label="On the wind">
        <DiscussionComment>
          <p>Maya: Worth a check?</p>
        </DiscussionComment>
        <DiscussionReplies>
          <DiscussionComment>
            <p>Jon: I will look</p>
          </DiscussionComment>
          <Composer onSend={() => undefined}>
            <ComposerInput aria-label="Reply on the wind" />
            <ComposerSend>Send</ComposerSend>
          </Composer>
        </DiscussionReplies>
        <DiscussionTrigger>1 reply</DiscussionTrigger>
        <DiscussionResolve>Resolve</DiscussionResolve>
        <DiscussionReopen>Reopen</DiscussionReopen>
      </Discussion>
    </DiscussionList>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("discussion for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the list, the thread, its comments and controls, and no Reopen", async () => {
    await start();
    const spoken = await read();
    expect(spoken).toContain("group, Comments");
    expect(spoken).toContain("group, On the wind");
    expect(spoken).toContain("article");
    expect(spoken).toContain("Maya: Worth a check?");
    expect(spoken).toContain("Jon: I will look");
    expect(spoken).toContain("button, 1 reply, 1 control, expanded");
    expect(spoken).toContain("button, Resolve");
    expect(spoken.join()).not.toContain("Reopen");
  });

  it("says the replies closed, and reads none of them", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "1 reply" }));
    const spoken = await read();
    expect(spoken).toContain("button, 1 reply, 1 control, not expanded");
    expect(spoken).toContain("Maya: Worth a check?");
    expect(spoken.join()).not.toMatch(/Jon|Reply on the wind/);
  });

  it("lands on Reopen after Resolve and folds the replies, then returns to Resolve", async () => {
    const { user, getByRole } = await start();
    act(() => getByRole("button", { name: "Resolve" }).focus());
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Reopen");
    expect((await read()).join()).not.toContain("Jon");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Resolve");
    expect(await read()).toContain("Jon: I will look");
  });
});
