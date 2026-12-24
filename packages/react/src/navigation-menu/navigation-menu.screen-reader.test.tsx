import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanel,
  NavigationMenuTrigger,
} from "./index.js";

async function start() {
  const view = setup(
    <NavigationMenu aria-label="Main">
      <NavigationMenuList>
        <NavigationMenuItem value="products">
          <NavigationMenuTrigger>
            Products<span aria-hidden="true">▾</span>
          </NavigationMenuTrigger>
          <NavigationMenuPanel>
            <NavigationMenuLink href="#analytics">Analytics</NavigationMenuLink>
            <NavigationMenuLink current href="#dashboards">
              Dashboards
            </NavigationMenuLink>
          </NavigationMenuPanel>
        </NavigationMenuItem>
        <NavigationMenuItem value="pricing">
          <NavigationMenuLink href="#pricing">Pricing</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readAll() {
  for (let step = 0; step < 20; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("navigation menu for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says a trigger is a closed button when focus lands on it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Products, 1 control, not expanded");
  });

  it("says the trigger is expanded after Enter, and each link in the panel", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Analytics");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("link, Dashboards, current page");
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Products, 1 control, expanded");
  });

  it("says the trigger is closed again after Escape from the panel", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}{ArrowDown}{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Products, 1 control, not expanded");
  });

  it("reads the landmark and each item's position, and nothing from a closed panel", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("navigation, Main");
    expect(spoken).toContain("listitem, level 1, position 2, set size 2");
    expect(spoken).toContain("link, Pricing");
    expect(spoken.join(" ")).not.toContain("Analytics");
    expect(spoken.join(" ")).not.toContain("▾");
  });
});
