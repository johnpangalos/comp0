import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Alert } from "./index.js";

function Fixture() {
  const [attempts, setAttempts] = useState(0);
  let message = "";
  if (attempts > 0) message = `Payment failed. Attempt ${attempts}.`;
  return (
    <>
      <button type="button" onClick={() => setAttempts(attempts + 1)}>
        Process payment
      </button>
      <Alert>{message}</Alert>
    </>
  );
}

async function start() {
  const view = setup(<Fixture />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("alert for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("interrupts with each new message without moving focus", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("assertive: Payment failed. Attempt 1.");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("assertive: Payment failed. Attempt 2.");
    expect(document.activeElement).toBe(getByRole("button"));
  });

  it("is read as an alert", async () => {
    const { user } = await start();
    await user.click(document.querySelector("button")!);
    await act(() => virtual.clearSpokenPhraseLog());
    for (let step = 0; step < 4; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("alert");
    expect(spoken).toContain("Payment failed. Attempt 1.");
  });
});
