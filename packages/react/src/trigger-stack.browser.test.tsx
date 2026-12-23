import { Fragment, type ReactNode } from "react";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { setup } from "../test/render.js";
import {
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Preview,
  PreviewContent,
  PreviewTrigger,
  Select,
  SelectOption,
  SelectPopover,
  SelectTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "./index.js";

afterEach(cleanup);

function Tipped({ children }: { children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger as={Fragment}>{children}</TooltipTrigger>
      <TooltipContent placement="top">Tip</TooltipContent>
    </Tooltip>
  );
}

function Stage({ children }: { children: ReactNode }) {
  return <div style={{ position: "absolute", left: 300, top: 200 }}>{children}</div>;
}

function expectBelow(surface: Element, trigger: Element) {
  const surfaceBox = surface.getBoundingClientRect();
  const triggerBox = trigger.getBoundingClientRect();
  expect(surfaceBox.width).toBeGreaterThan(0);
  expect(surfaceBox.top).toBeCloseTo(triggerBox.bottom, 0);
  expect(surfaceBox.left).toBeCloseTo(triggerBox.left, 0);
}

function expectAbove(surface: Element, trigger: Element) {
  const surfaceBox = surface.getBoundingClientRect();
  expect(surfaceBox.width).toBeGreaterThan(0);
  expect(surfaceBox.bottom).toBeCloseTo(trigger.getBoundingClientRect().top, 0);
}

describe("a tooltip on another surface's trigger", () => {
  it("opens the popover at its trigger and shows the tooltip there too", async () => {
    const { user, getByRole } = setup(
      <Stage>
        <Popover>
          <Tipped>
            <PopoverTrigger>Filter</PopoverTrigger>
          </Tipped>
          <PopoverContent aria-label="Filters" placement="bottom start">
            Filters
          </PopoverContent>
        </Popover>
      </Stage>,
    );
    const trigger = getByRole("button", { name: "Filter" });
    await user.hover(trigger);
    expectAbove(getByRole("tooltip"), trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await user.click(trigger);
    const popover = getByRole("dialog", { name: "Filters" });
    expectBelow(popover, trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(popover.id);
    await expectNoAxeViolations(document.body);
  });

  it("opens a menu at its trigger and keeps the menu named by it", async () => {
    const { user, getByRole } = setup(
      <Stage>
        <Menu>
          <Tipped>
            <MenuTrigger>Actions</MenuTrigger>
          </Tipped>
          <MenuPopover data-testid="surface" placement="bottom start">
            <MenuList>
              <MenuItem>Rename</MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
      </Stage>,
    );
    const trigger = getByRole("button", { name: "Actions" });
    await user.click(trigger);
    const menu = getByRole("menu", { name: "Actions" });
    expectBelow(menu.closest("[popover]")!, trigger);
  });

  it("opens a select at its trigger and keeps the trigger's own id", async () => {
    const { user, getByRole } = setup(
      <Stage>
        <Select id="size">
          <Tipped>
            <SelectTrigger aria-label="Size">Size</SelectTrigger>
          </Tipped>
          <SelectPopover aria-label="Sizes" placement="bottom start">
            <SelectOption value="small">Small</SelectOption>
          </SelectPopover>
        </Select>
      </Stage>,
    );
    const trigger = getByRole("button", { name: "Size" });
    expect(trigger.id).toBe("size");
    await user.click(trigger);
    expectBelow(getByRole("listbox"), trigger);
  });

  it("places both surfaces when the tooltip trigger is the inner part", async () => {
    const { user, getByRole } = setup(
      <Stage>
        <Menu>
          <Tooltip>
            <MenuTrigger as={Fragment}>
              <TooltipTrigger>Actions</TooltipTrigger>
            </MenuTrigger>
            <TooltipContent placement="top">Tip</TooltipContent>
          </Tooltip>
          <MenuPopover placement="bottom start">
            <MenuList>
              <MenuItem>Rename</MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
      </Stage>,
    );
    const trigger = getByRole("button", { name: "Actions" });
    await user.hover(trigger);
    expectAbove(getByRole("tooltip"), trigger);
    await user.click(trigger);
    expectBelow(getByRole("menu").closest("[popover]")!, trigger);
  });

  it("lets a preview wrap a popover trigger", async () => {
    const { user, getByRole } = setup(
      <Stage>
        <Popover>
          <Preview>
            <PreviewTrigger as={Fragment}>
              <PopoverTrigger>Ada</PopoverTrigger>
            </PreviewTrigger>
            <PreviewContent>Card</PreviewContent>
          </Preview>
          <PopoverContent aria-label="Profile" placement="bottom start">
            Profile
          </PopoverContent>
        </Popover>
      </Stage>,
    );
    const trigger = getByRole("button", { name: "Ada" });
    await user.click(trigger);
    expectBelow(getByRole("dialog", { name: "Profile" }), trigger);
  });
});
