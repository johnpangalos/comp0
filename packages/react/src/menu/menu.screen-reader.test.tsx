import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  Menu,
  MenuGroup,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuSeparator,
  MenuTrigger,
} from "./index.js";

const closed = "button, Actions, 1 control, not expanded, has popup menu";
// A separator and a group each start a new set, so this item is alone in its own.
const share = "menuitem, Share to, 1 control, not expanded, has popup menu, position 1, set size 1";
const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <Menu>
      <MenuTrigger>Actions</MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuGroup aria-label="Document">
            <MenuItem value="rename">Rename</MenuItem>
            <MenuItem value="duplicate">Duplicate</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <Menu>
            <MenuTrigger>Share to</MenuTrigger>
            <MenuPopover>
              <MenuList>
                <MenuItem value="email">Email</MenuItem>
                <MenuItem value="copy-link">Copy link</MenuItem>
              </MenuList>
            </MenuPopover>
          </Menu>
        </MenuList>
      </MenuPopover>
    </Menu>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("menu for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the trigger opens a menu, and reads no item of the closed menu", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    const spoken = (await read(4)).join(" ");
    expect(spoken).toContain(closed);
    expect(spoken).not.toContain("menuitem");
  });

  it("says each item and its position, the submenu, and each way out", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Rename, position 1, set size 2");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Duplicate, position 2, set size 2");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(share);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Email, position 1, set size 2");
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe(share);
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
  });

  it("reads the open menu by name, with its group and no closed submenu item", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    const spoken = await read(14);
    expect(spoken).toContain("menu, Actions, orientated vertically");
    expect(spoken).toContain("group, Document");
    expect(spoken.join(" ")).not.toContain("Email");
  });

  it("changes no context on focus, or on a letter typed outside the menu", async () => {
    const { user } = await start();
    document.addEventListener("submit", onSubmit);
    await user.keyboard("r");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    await user.keyboard("r");
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });
});
