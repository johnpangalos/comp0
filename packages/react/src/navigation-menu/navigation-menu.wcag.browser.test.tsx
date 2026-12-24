import { act } from "react";
import { expect, it } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { render } from "../../test/render.js";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanel,
  NavigationMenuTrigger,
} from "../index.js";

// Longer than the hover delays the menu opens and closes with.
const wait = () => act(() => new Promise((resolve) => setTimeout(resolve, 500)));

it("lets the pointer onto a hover-opened panel, keeps it, and dismisses it with Escape", async () => {
  const { unmount } = render(
    <>
      <NavigationMenu aria-label="Main">
        <NavigationMenuList>
          <NavigationMenuItem value="products">
            <NavigationMenuTrigger data-trigger="">Products</NavigationMenuTrigger>
            <NavigationMenuPanel>
              <NavigationMenuLink href="#details" data-details="">
                Product details
              </NavigationMenuLink>
            </NavigationMenuPanel>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      <input aria-label="Search" />
    </>,
  );
  const trigger = page.getByRole("button", { name: "Products" });
  const search = page.getByRole("textbox", { name: "Search" });
  act(() => (search.element() as HTMLElement).focus());

  await commands.pointerSequence([{ type: "move", selector: "[data-trigger]" }]);
  await wait();
  await expect.element(trigger).toHaveAttribute("aria-expanded", "true");

  await commands.pointerSequence([{ type: "move", selector: "[data-details]" }]);
  await wait();
  await expect.element(trigger).toHaveAttribute("aria-expanded", "true");

  await act(async () => userEvent.keyboard("{Escape}"));
  await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  await expect.element(search).toHaveFocus();
  unmount();
});
