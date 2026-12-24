import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { DialogClose, DialogDescription, DialogTitle, DialogTrigger } from "../index.js";
import { AlertDialog, AlertDialogContent } from "./index.js";

async function start() {
  const view = setup(
    <AlertDialog>
      <DialogTrigger>Delete draft</DialogTrigger>
      <AlertDialogContent>
        <DialogTitle>Delete this draft?</DialogTitle>
        <DialogDescription>This action cannot be undone.</DialogDescription>
        <DialogClose>Cancel</DialogClose>
        <DialogClose>Delete</DialogClose>
      </AlertDialogContent>
    </AlertDialog>,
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

describe("alert dialog for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says a collapsed button that opens a dialog, and nothing of the closed dialog", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Delete draft, 1 control, not expanded, has popup dialog",
    );
    const spoken = await read(6);
    expect(spoken).toContain("button, Delete draft, 1 control, not expanded, has popup dialog");
    expect(spoken.join()).not.toContain("cannot be undone");
  });

  it("announces the question and reads it as a modal alert dialog", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("assertive: Delete this draft?");
    const spoken = await read(9);
    expect(spoken).toContain(
      "alertdialog, Delete this draft?, This action cannot be undone., modal",
    );
    expect(spoken).toContain("button, Cancel");
    expect(spoken).toContain("button, Delete");
    expect(spoken.join()).not.toContain("Delete draft");
  });

  it("says the trigger is collapsed again after Cancel", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.click(getByRole("button", { name: "Cancel" }));
    const spoken = await read(3);
    expect(spoken).toContain("button, Delete draft, 1 control, not expanded, has popup dialog");
    expect(spoken.join()).not.toContain("cannot be undone");
  });
});
