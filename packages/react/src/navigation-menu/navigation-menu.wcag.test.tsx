import { act } from "react";
import { fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanel,
  NavigationMenuTrigger,
} from "./index.js";

// Longer than the hover delays the menu opens and closes with.
const wait = () => act(() => new Promise((resolve) => setTimeout(resolve, 500)));

function Fixture() {
  return (
    <>
      <NavigationMenu aria-label="Main">
        <NavigationMenuList>
          <NavigationMenuItem value="products">
            <NavigationMenuTrigger>Products</NavigationMenuTrigger>
            <NavigationMenuPanel>
              <NavigationMenuLink href="#analytics">Analytics</NavigationMenuLink>
            </NavigationMenuPanel>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      <input aria-label="Search" />
    </>
  );
}

describe("navigation menu pointer and keyboard access", () => {
  it("keeps a tapped panel open after the finger lifts", async () => {
    const { user, getByRole } = setup(<Fixture />);
    const trigger = getByRole("button", { name: "Products" });
    await user.pointer({ keys: "[TouchA]", target: trigger });
    // A browser ends a touch with pointerleave, which user-event does not send.
    fireEvent.pointerOut(trigger, { pointerType: "touch", relatedTarget: document.body });
    await wait();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });

  it("closes a tapped panel on a tap outside when the tap moved no focus", async () => {
    const { user, getByRole } = setup(<Fixture />);
    const trigger = getByRole("button", { name: "Products" });
    // As in Safari, which does not focus a button that is tapped or clicked.
    trigger.addEventListener("mousedown", (event) => event.preventDefault());
    await user.pointer({ keys: "[TouchA]", target: trigger });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(document.body);
    await user.pointer({ keys: "[TouchA]", target: document.body });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("dismisses a hover-opened panel with Escape while focus is elsewhere", async () => {
    const { user, getByRole } = setup(<Fixture />);
    const trigger = getByRole("button", { name: "Products" });
    const search = getByRole("textbox", { name: "Search" });
    await act(() => search.focus());
    await user.hover(trigger);
    await wait();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{Escape}");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(search);
  });

  it("opens nothing and moves nowhere when a trigger or link receives focus", async () => {
    const { user, getByRole } = setup(<Fixture />);
    const trigger = getByRole("button", { name: "Products" });
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await user.tab();
    expect(document.activeElement).toBe(getByRole("textbox", { name: "Search" }));
  });

  it("ignores letters and digits typed with or without focus in the menu", async () => {
    const { user, getByRole } = setup(<Fixture />);
    const trigger = getByRole("button", { name: "Products" });
    await user.keyboard("p1");
    await user.tab();
    await user.keyboard("pa1?");
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });
});
