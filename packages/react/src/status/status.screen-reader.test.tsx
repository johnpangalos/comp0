import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Status } from "./index.js";

function Fixture() {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setSaved(true)}>
        Save draft
      </button>
      <Status>{saved ? "Draft saved." : ""}</Status>
    </>
  );
}

async function start() {
  const view = setup(<Fixture />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("status for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the new message politely while focus stays on the button", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Draft saved.");
    expect(document.activeElement).toBe(getByRole("button"));
  });

  it("is read as a status with its message", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button"));
    await act(() => virtual.clearSpokenPhraseLog());
    for (let step = 0; step < 4; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("status");
    expect(spoken).toContain("Draft saved.");
  });
});
