import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Status } from "../status/index.js";
import { Feedback, FeedbackButton, type FeedbackValue } from "./index.js";

const thanks = { "": "", good: "Glad that helped.", bad: "Thanks, we will look into it." };

function Rating() {
  const [rating, setRating] = useState<FeedbackValue | "">("");
  return (
    <>
      <Feedback aria-label="Rate this answer" value={rating} onChange={setRating}>
        <FeedbackButton value="good" aria-label="Good answer">
          <svg aria-hidden="true" />
        </FeedbackButton>
        <FeedbackButton value="bad" aria-label="Bad answer">
          <svg aria-hidden="true" />
        </FeedbackButton>
      </Feedback>
      <Status>{thanks[rating]}</Status>
    </>
  );
}

async function start() {
  const view = setup(<Rating />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function heard(action: () => Promise<unknown>) {
  await act(() => virtual.clearSpokenPhraseLog());
  await action();
  return virtual.spokenPhraseLog();
}

describe("feedback for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  // The virtual reader also reads a button's value attribute; browsers do not expose it.
  it("says the group and whether each rating is pressed", async () => {
    await start();
    for (let step = 0; step < 5; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("group, Rate this answer");
    expect(spoken).toContain("button, Good answer, good, not pressed");
    expect(spoken).toContain("button, Bad answer, bad, not pressed");
  });

  it("announces the reply when a rating is given, and the new state on returning", async () => {
    const { user } = await start();
    await user.tab();
    expect(await heard(() => user.keyboard("{Enter}"))).toContain("polite: Glad that helped.");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Bad answer, bad, not pressed");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Good answer, good, pressed");
  });
});
