import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./index.js";

const trigger = "button, Open dialog, 1 control, not expanded, has popup dialog";

async function start() {
  const view = setup(
    <Dialog>
      <DialogTrigger>Open dialog</DialogTrigger>
      <DialogContent>
        <DialogTitle>Ready to publish?</DialogTitle>
        <DialogDescription>This dialog is scoped to this example.</DialogDescription>
        <DialogClose>Done</DialogClose>
      </DialogContent>
    </Dialog>,
  );
  // The content is portalled into the body.
  await act(() => virtual.start({ container: document.body }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("dialog for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says a collapsed button that opens a dialog, and nothing of the closed dialog", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
    const spoken = await read(4);
    expect(spoken).toContain(trigger);
    expect(spoken.join()).not.toContain("publish");
  });

  it("says the dialog's name and description, and reads only what is inside it", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await virtual.clearSpokenPhraseLog();
    await user.tab();
    expect(await virtual.spokenPhraseLog()).toEqual([
      "dialog, Ready to publish?, This dialog is scoped to this example., modal",
      "button, Done",
    ]);
    const spoken = await read(8);
    expect(spoken).toContain("heading, Ready to publish?, level 2");
    expect(spoken.join()).not.toContain("Open dialog");
  });

  it("says the trigger is collapsed again after Done", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.click(getByRole("button", { name: "Done" }));
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
  });
});
