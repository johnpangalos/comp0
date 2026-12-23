import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Button, Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from "../index.js";
import { SplitButton } from "./index.js";

async function start() {
  const view = setup(
    <SplitButton aria-label="Save">
      <Button>Save</Button>
      <Menu>
        <MenuTrigger aria-label="More save options">▾</MenuTrigger>
        <MenuPopover>
          <MenuList>
            <MenuItem value="save-as">Save as…</MenuItem>
            <MenuItem value="save-copy">Save a copy…</MenuItem>
          </MenuList>
        </MenuPopover>
      </Menu>
    </SplitButton>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const trigger = "button, More save options, 1 control, not expanded, has popup menu";

describe("split button for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named group and its two buttons, and nothing of the closed menu", async () => {
    await start();
    for (let step = 0; step < 6; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("group, Save");
    expect(spoken).toContain("button, Save");
    expect(spoken).toContain(trigger);
    expect(spoken.join()).not.toContain("menuitem");
  });

  it("says each segment as the arrow keys move between them", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Save");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
    await user.keyboard("{Home}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Save");
  });

  it("says the menu items, and the collapsed menu button after Escape", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Save as…, position 1, set size 2");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("menuitem, Save a copy…, position 2, set size 2");
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
  });
});
