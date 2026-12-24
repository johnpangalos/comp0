import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { MenuItem } from "../menu/MenuItem.js";
import { MenuList } from "../menu/MenuList.js";
import { MenuPopover } from "../menu/MenuPopover.js";
import { ContextMenu, ContextMenuTrigger } from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start() {
  const view = setup(
    <ContextMenu>
      <ContextMenuTrigger tabIndex={0}>Right-click here (or press Shift+F10)</ContextMenuTrigger>
      <MenuPopover>
        <MenuList aria-label="Attachment actions">
          <MenuItem value="download">Download</MenuItem>
          <MenuItem value="remove">Remove</MenuItem>
        </MenuList>
      </MenuPopover>
    </ContextMenu>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

describe("context menu for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the area's instructions and nothing of the closed menu", async () => {
    await start();
    const spoken = await read(8);
    expect(spoken).toContain("Right-click here (or press Shift+F10)");
    expect(spoken.join()).not.toMatch(/menu|Download/);
  });

  it("says the first item on opening, and reads the named menu", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Shift>}{F10}{/Shift}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Download, position 1, set size 2");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Remove, position 2, set size 2");
    expect(await read(10)).toContain("menu, Attachment actions, orientated vertically");
  });

  it("reads no item once Escape has closed the menu", async () => {
    const { user, getByText } = await start();
    await user.tab();
    await user.keyboard("{Shift>}{F10}{/Shift}{Escape}");
    expect(document.activeElement).toBe(getByText(/Right-click here/));
    const spoken = await read(8);
    expect(spoken).toContain("Right-click here (or press Shift+F10)");
    expect(spoken.join()).not.toContain("menuitem");
  });
});
