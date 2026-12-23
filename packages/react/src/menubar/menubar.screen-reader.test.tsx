import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuSeparator,
  MenuTrigger,
} from "../menu/index.js";
import { Menubar } from "./index.js";

const file = "menuitem, File, 1 control, not expanded, has popup menu, position 1, set size 3";
const edit = "menuitem, Edit, 1 control, not expanded, has popup menu, position 2, set size 3";
const format =
  "menuitem, Format, 1 control, disabled, not expanded, has popup menu, position 3, set size 3";

async function start() {
  const view = setup(
    <Menubar aria-label="Notes">
      <Menu>
        <MenuTrigger>File</MenuTrigger>
        <MenuPopover>
          <MenuList>
            <MenuItem value="new">New note</MenuItem>
            <MenuSeparator />
            <MenuItem value="delete">Delete</MenuItem>
          </MenuList>
        </MenuPopover>
      </Menu>
      <Menu>
        <MenuTrigger>Edit</MenuTrigger>
        <MenuPopover>
          <MenuList>
            <MenuItem value="undo">Undo</MenuItem>
          </MenuList>
        </MenuPopover>
      </Menu>
      <Menu>
        <MenuTrigger disabled>Format</MenuTrigger>
        <MenuPopover>
          <MenuList>
            <MenuItem value="bold">Bold</MenuItem>
          </MenuList>
        </MenuPopover>
      </Menu>
    </Menubar>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("menubar for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named bar and its items, and no closed menu", async () => {
    await start();
    expect(await read(6)).toEqual([
      "menubar, Notes, orientated horizontally",
      file,
      edit,
      format,
      "end of menubar, Notes, orientated horizontally",
      "end of document",
    ]);
  });

  it("says each item's position and disabled state as the arrows move", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(file);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(edit);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(format);
  });

  it("says where focus goes on opening, moving across and closing a menu", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, New note, position 1, set size 2");
    const spoken = await read(14);
    expect(spoken).toContain("menu, File, orientated vertically");
    expect(spoken).not.toContain("menuitem, Undo, position 1, set size 1");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Undo, position 1, set size 1");
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe(edit);
  });

  it("does nothing for a letter typed while the bar does not have focus", async () => {
    const { user } = await start();
    await user.keyboard("e");
    expect(document.activeElement).toBe(document.body);
    const spoken = await read(4);
    expect(spoken).toContain(edit);
    expect(spoken.join()).not.toContain("New note");
  });
});
