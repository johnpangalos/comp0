import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Button } from "./index.js";

async function start(ui: React.ReactElement) {
  const view = setup(ui);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

function Save() {
  const [saved, setSaved] = useState(false);
  return <Button onClick={() => setSaved(true)}>{saved ? "Saved" : "Save changes"}</Button>;
}

describe("button for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the button's name, and the new name once pressed", async () => {
    const { user } = await start(<Save />);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Save changes");
    await user.keyboard("{Enter}");
    await act(() => virtual.next());
    await act(() => virtual.previous());
    expect(await virtual.lastSpokenPhrase()).toBe("button, Saved");
  });

  it("says when a button is busy or disabled, and as what element it is rendered", async () => {
    const onClick = vi.fn();
    const { user } = await start(
      <>
        <Button pending>Save</Button>
        <Button disabled>Delete</Button>
        <Button as="div" disabled onClick={onClick}>
          Archive
        </Button>
        <Button as="div">Share</Button>
      </>,
    );
    for (let step = 0; step < 6; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("button, Save, busy, disabled");
    expect(spoken).toContain("button, Delete, disabled");
    expect(spoken).toContain("button, Archive, disabled");
    expect(spoken).toContain("button, Share");
    await user.tab();
    await user.keyboard("{Enter} ");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Archive, disabled");
    expect(onClick).not.toHaveBeenCalled();
  });
});
