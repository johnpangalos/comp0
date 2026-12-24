import { userEvent } from "vitest/browser";
import { describe, expect, it } from "vitest";
import { render } from "../../test/render.js";
import { Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from "../menu/index.js";
import { Menubar } from "./index.js";

describe("menubar hover content", () => {
  it("keeps a menu opened by hover while the pointer moves onto it, and Escape dismisses it", async () => {
    const { container, unmount } = render(
      <Menubar aria-label="Notes">
        <Menu id="file">
          <MenuTrigger>File</MenuTrigger>
          <MenuPopover offset={4} placement="bottom start">
            <MenuList>
              <MenuItem>New note</MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
        <Menu id="edit">
          <MenuTrigger>Edit</MenuTrigger>
          <MenuPopover offset={4} placement="bottom start">
            <MenuList>
              <MenuItem>Undo</MenuItem>
              <MenuItem>Redo</MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
      </Menubar>,
    );
    const file = container.querySelector<HTMLElement>("#file-trigger")!;
    const edit = container.querySelector<HTMLElement>("#edit-trigger")!;
    const item = () =>
      Array.from(document.querySelectorAll<HTMLElement>("[role='menuitem']")).find(
        (element) => element.textContent === "Redo",
      )!;

    await userEvent.click(file);
    await userEvent.hover(edit);
    await expect.poll(() => edit.getAttribute("aria-expanded")).toBe("true");
    await userEvent.hover(item());
    expect(edit.getAttribute("aria-expanded")).toBe("true");
    expect(item().checkVisibility()).toBe(true);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => edit.getAttribute("aria-expanded")).toBe("false");
    expect(file.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(edit);
    unmount();
  });
});
