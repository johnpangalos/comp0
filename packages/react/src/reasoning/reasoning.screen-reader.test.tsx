import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Reasoning, ReasoningContent, ReasoningSummary } from "./index.js";

// jsdom does not hide a closed <details>'s content; reasoning.apg.browser.test.tsx checks that.
function Example({ thinking }: { thinking: boolean }) {
  return (
    <Reasoning busy={thinking}>
      <ReasoningSummary>{thinking ? "Thinking…" : "Thought for 3 seconds"}</ReasoningSummary>
      <ReasoningContent>
        <ol>
          <li>Read the timetables.</li>
        </ol>
      </ReasoningContent>
    </Reasoning>
  );
}

async function start(thinking: boolean) {
  const view = setup(<Example thinking={thinking} />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("reasoning for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says it is busy and thinking while the model works, and takes no focus", async () => {
    await start(true);
    expect(await virtual.lastSpokenPhrase()).toBe("group, busy");
    await act(() => virtual.next());
    expect(await virtual.lastSpokenPhrase()).toBe("Thinking…, 1 control");
    expect(document.activeElement).toBe(document.body);
  });

  it("says the summary on focus", async () => {
    const { user } = await start(true);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("Thinking…, 1 control");
  });

  it("is no longer busy once done, and says how long it thought", async () => {
    const { rerender } = await start(true);
    rerender(<Example thinking={false} />);
    await act(() => virtual.stop());
    await act(() => virtual.start({ container: document.body }));
    await act(() => virtual.next());
    expect(await virtual.lastSpokenPhrase()).toBe("group");
    await act(() => virtual.next());
    expect(await virtual.lastSpokenPhrase()).toBe("Thought for 3 seconds, 1 control");
  });
});
