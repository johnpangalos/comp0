import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { cleanupRoots, render } from "../../test/render.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "../index.js";

function show() {
  render(
    <div style={{ padding: 80 }}>
      <Tooltip>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent placement="top" offset={6}>
          Saves the draft
        </TooltipContent>
      </Tooltip>
      <p>Elsewhere</p>
    </div>,
  );
}

const trigger = () => page.getByRole("button", { name: "Save" });
const tooltip = () => page.getByRole("tooltip");
const wait = () => new Promise((resolve) => setTimeout(resolve, 600));

describe("tooltip content on hover or focus", () => {
  afterEach(async () => {
    cleanupRoots();
    await userEvent.unhover(document.body);
  });

  it("can be hovered, stays while hovered, and is dismissed with Escape", async () => {
    show();
    await userEvent.hover(trigger());
    await userEvent.hover(tooltip());
    await wait();
    await expect.element(tooltip()).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(tooltip()).not.toBeInTheDocument();
  });

  it("stays while the trigger keeps keyboard focus, after the pointer leaves", async () => {
    show();
    await userEvent.tab();
    await userEvent.hover(trigger());
    await userEvent.hover(tooltip());
    await userEvent.hover(page.getByText("Elsewhere"));
    await wait();
    await expect.element(tooltip()).toBeVisible();
    await userEvent.tab();
    await expect.element(tooltip()).not.toBeInTheDocument();
  });
});
