import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { cleanupRoots, render } from "../../test/render.js";
import { Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from "../index.js";

describe("menu content shown on hover", () => {
  afterEach(cleanupRoots);

  it("lets the pointer onto a submenu, keeps it open and dismisses it with Escape", async () => {
    render(
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuPopover>
          <MenuList>
            <MenuItem value="rename">Rename</MenuItem>
            <Menu>
              <MenuTrigger>Share to</MenuTrigger>
              <MenuPopover placement="right top" offset={4}>
                <MenuList>
                  <MenuItem value="email">Email</MenuItem>
                </MenuList>
              </MenuPopover>
            </Menu>
          </MenuList>
        </MenuPopover>
      </Menu>,
    );
    await userEvent.click(page.getByRole("button", { name: "Actions" }));
    const share = page.getByRole("menuitem", { name: "Share to" });
    await userEvent.hover(share);
    await userEvent.hover(page.getByRole("menuitem", { name: "Email" }));
    await new Promise((resolve) => setTimeout(resolve, 500));
    await expect.element(page.getByRole("menuitem", { name: "Email" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("menuitem", { name: "Email" })).not.toBeInTheDocument();
    await expect.element(share).toHaveFocus();
  });
});
