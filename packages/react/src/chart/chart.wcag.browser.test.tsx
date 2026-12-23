import { act } from "react";
import { page, userEvent } from "vitest/browser";
import { describe, expect, it } from "vitest";
import { render } from "../../test/render.js";
import { BarChart, BarChartBar, BarChartPlot, ChartTooltip } from "../index.js";

// Longer than the tooltip's hover-clear delay.
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 400)));

describe("chart content on hover or focus", () => {
  it("can be hovered, stays until left, and closes on Escape without moving focus", async () => {
    const { unmount } = render(
      <BarChart values={[{ label: "Free", value: 4 }]} categoryLabel="Plan" valueLabel="Users">
        <BarChartPlot aria-label="Users by plan">
          {(bar) => (
            <BarChartBar bar={bar}>
              <rect x={bar.x} y={bar.y} width={bar.width} height={bar.height} />
            </BarChartBar>
          )}
        </BarChartPlot>
        <ChartTooltip />
      </BarChart>,
    );
    const bar = page.getByRole("img", { name: "Plan: Free, Users: 4" });
    const tooltip = page.getByRole("tooltip");

    await act(async () => userEvent.hover(bar));
    await expect.element(tooltip).toBeVisible();
    await act(async () => userEvent.hover(tooltip));
    await settle();
    await expect.element(tooltip).toBeVisible();

    await act(async () => userEvent.keyboard("{Escape}"));
    await expect.element(tooltip).not.toBeInTheDocument();

    await act(async () => userEvent.unhover(tooltip));
    await act(async () => userEvent.tab());
    await settle();
    await expect.element(tooltip).toBeVisible();
    await act(async () => userEvent.keyboard("{Escape}"));
    await expect.element(tooltip).not.toBeInTheDocument();
    expect(document.activeElement).toBe(bar.element());
    unmount();
  });
});
