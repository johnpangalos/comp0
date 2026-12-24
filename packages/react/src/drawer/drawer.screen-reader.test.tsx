import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "./index.js";

const trigger = "button, Open settings, 1 control, not expanded, has popup dialog";
const dialog = "dialog, Settings, Drag the panel toward the right edge to dismiss it., modal";

async function start() {
  const view = setup(
    <Drawer side="right">
      <DrawerTrigger>Open settings</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>Settings</DrawerTitle>
        <DrawerDescription>Drag the panel toward the right edge to dismiss it.</DrawerDescription>
        <DrawerClose aria-label="Close settings">×</DrawerClose>
        <label>
          Product updates
          <input type="checkbox" defaultChecked />
        </label>
      </DrawerContent>
    </Drawer>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("drawer for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the trigger opens a dialog, and reads nothing of the closed drawer", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
    const spoken = (await read(4)).join(" ");
    expect(spoken).toContain(trigger);
    expect(spoken).not.toContain("Settings,");
    expect(spoken).not.toContain("Product updates");
  });

  it("reads the open drawer by name and description, with its controls", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    const spoken = await read(12);
    expect(spoken).toContain(dialog);
    expect(spoken).toContain("heading, Settings, level 2");
    expect(spoken).toContain("button, Close settings");
    expect(spoken).toContain("checkbox, Product updates, checked");
  });

  it("closes with a single click on the close button, without any swipe", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Open settings" }));
    await user.click(getByRole("button", { name: "Close settings" }));
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
  });
});
