import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { FileTrigger } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <form>
      <FileTrigger aria-label="Choose a file" aria-describedby="limit" name="example-file">
        Choose a file
      </FileTrigger>
      <p id="limit">Text files only</p>
      <FileTrigger aria-label="Choose a photo" hidden>
        Choose a photo
      </FileTrigger>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("file trigger for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the control's name and description when the keyboard reaches it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("Choose a file, Text files only");
  });

  it("does not read a hidden input as a control", async () => {
    await start();
    for (let step = 0; step < 8; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("Choose a file, Text files only");
    expect(spoken).toContain("Choose a photo");
    expect(spoken.filter((phrase) => phrase.startsWith("Choose a photo,"))).toEqual([]);
  });

  it("says the chosen file, and submits nothing when one is chosen", async () => {
    const { user, getByLabelText } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    const input = getByLabelText("Choose a file", { selector: "input" }) as HTMLInputElement;
    await user.upload(input, new File(["a"], "a.txt", { type: "text/plain" }));
    expect(await virtual.lastSpokenPhrase()).toBe(
      "Choose a file, C:\\fakepath\\a.txt, Text files only",
    );
    expect(document.activeElement).toBe(input);
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });
});
