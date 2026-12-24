import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "./index.js";

async function start() {
  const view = setup(
    <Popover>
      <PopoverTrigger>Show details</PopoverTrigger>
      <PopoverContent placement="bottom start">
        <PopoverArrow>
          <span>arrow</span>
        </PopoverArrow>
        <PopoverTitle>New release</PopoverTitle>
        <PopoverDescription>Version 0.1 is ready to explore.</PopoverDescription>
        <PopoverClose>Close</PopoverClose>
      </PopoverContent>
    </Popover>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function heard(action: () => Promise<unknown>) {
  await act(() => virtual.clearSpokenPhraseLog());
  await action();
  return virtual.spokenPhraseLog();
}

const closed = "button, Show details, 1 control, not expanded, has popup dialog";

describe("popover for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the trigger is collapsed and reads nothing of the closed panel", async () => {
    await start();
    for (let step = 0; step < 6; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain(closed);
    expect(spoken.join()).not.toContain("New release");
  });

  it("says the dialog's name and description on opening, and the trigger on closing", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    const opened = await heard(() => user.keyboard("{Enter}"));
    expect(opened).toContain("dialog, New release, Version 0.1 is ready to explore.");
    expect(opened).toContain("button, Close");
    const reread = await heard(async () => {
      for (let step = 0; step < 8; step++) await act(() => virtual.next());
    });
    expect(reread).toContain("button, Show details, 1 control, expanded, has popup dialog");
    expect(reread.join()).not.toContain("arrow");
    await user.tab({ shift: true });
    await user.tab();
    expect(await heard(() => user.keyboard("{Escape}"))).toContain(closed);
  });
});
