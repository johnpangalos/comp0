import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Status } from "../status/Status.js";
import { Suggestion, Suggestions } from "./index.js";

function Example({ disabled }: { disabled?: boolean | undefined }) {
  const [sent, setSent] = useState("");
  return (
    <>
      <Suggestions aria-label="Suggested replies" disabled={disabled} onSend={setSent}>
        <Suggestion value="Plan a day trip for Saturday">Plan a day trip</Suggestion>
        <Suggestion value="Find a quiet beach nearby">Find a quiet beach</Suggestion>
      </Suggestions>
      <Status>{sent && `You asked: ${sent}.`}</Status>
    </>
  );
}

async function start(disabled?: boolean | undefined) {
  const view = setup(<Example disabled={disabled} />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("suggestions for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named group of buttons", async () => {
    await start();
    for (let step = 0; step < 3; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toEqual([
      "group, Suggested replies",
      "button, Plan a day trip",
      "button, Find a quiet beach",
      "end of group, Suggested replies",
    ]);
  });

  it("announces what was sent and keeps focus on the button", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Plan a day trip");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: You asked: Plan a day trip for Saturday.",
    );
    expect(document.activeElement).toBe(getByRole("button", { name: "Plan a day trip" }));
  });

  it("says each suggestion is disabled while the group is", async () => {
    await start(true);
    for (let step = 0; step < 2; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain("button, Find a quiet beach, disabled");
  });
});
