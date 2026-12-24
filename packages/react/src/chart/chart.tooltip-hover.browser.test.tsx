import { act } from "react";
import { fireEvent } from "@testing-library/react";
import { page, userEvent } from "vitest/browser";
import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, render } from "../../test/render.js";
import { BarChart } from "../bar-chart/BarChart.js";
import { BarChartBar, BarChartPlot } from "../bar-chart/BarChartPlot.js";
import { ChartTooltip } from "../index.js";

/** Two stacked marks: the upper one and then a gap lie between the lower one and its tooltip. */
function show() {
  render(
    <div style={{ padding: "300px 150px 150px" }}>
      <BarChart
        categoryLabel="Item"
        valueLabel="Count"
        values={[
          { label: "Lower", value: 1 },
          { label: "Upper", value: 2 },
        ]}
      >
        <svg viewBox="0 0 100 200" width="100" height="200">
          <BarChartPlot aria-label="Values">
            {(bar) => (
              <BarChartBar key={bar.index} bar={bar}>
                <rect y={bar.index === 0 ? 100 : 0} width="100" height="100" />
              </BarChartBar>
            )}
          </BarChartPlot>
        </svg>
        <ChartTooltip offset={140} style={{ width: "100px", height: "40px" }} />
      </BarChart>
      <button type="button">Elsewhere</button>
    </div>,
  );
}

const mark = (name: string) =>
  document.querySelector<SVGGElement>(`[data-comp0='bar-chart-bar'][data-label='${name}']`)!;
const tooltip = () => document.querySelector<HTMLElement>("[data-comp0='chart-tooltip']")!;
const hover = (element: Element) => act(async () => userEvent.hover(element));
const wait = (time: number) => act(() => new Promise((resolve) => setTimeout(resolve, time)));

describe("chart tooltip hover", () => {
  afterEach(async () => {
    cleanupRoots();
    await userEvent.unhover(document.body);
  });

  it("keeps a tooltip while the pointer crosses another mark to reach it", async () => {
    show();
    await hover(mark("Lower"));
    expect(tooltip().textContent).toBe("Item: Lower, Count: 1");
    await hover(mark("Upper"));
    expect(tooltip().textContent).toBe("Item: Lower, Count: 1");
    await hover(tooltip());
    await wait(500);
    expect(tooltip().textContent).toBe("Item: Lower, Count: 1");
    expect(tooltip().hidden).toBe(false);

    await act(async () => userEvent.keyboard("{Escape}"));
    expect(tooltip().hidden).toBe(true);
  });

  it("shows the other mark's tooltip once the pointer rests on it", async () => {
    show();
    await hover(mark("Lower"));
    await hover(mark("Upper"));
    await wait(500);
    expect(tooltip().textContent).toBe("Item: Upper, Count: 2");
  });

  it("closes on blur after the pointer left one mark and focus reached another", async () => {
    show();
    await hover(mark("Lower"));
    await hover(page.getByRole("button", { name: "Elsewhere" }).element());
    await act(async () => mark("Upper").focus());
    expect(tooltip().textContent).toBe("Item: Upper, Count: 2");
    await act(async () => mark("Upper").blur());
    await wait(500);
    expect(tooltip().hidden).toBe(true);
  });

  it("closes when the pointer leaves the window on its way to the tooltip", async () => {
    show();
    await hover(mark("Lower"));
    // The gap between the upper mark and the tooltip.
    const upper = mark("Upper").getBoundingClientRect();
    const body = document.body.getBoundingClientRect();
    const gap = { x: upper.x + 50 - body.x, y: upper.y - 20 - body.y };
    await act(async () => userEvent.hover(document.body, { position: gap }));
    await wait(500);
    expect(tooltip().hidden).toBe(false);
    // The browser driver cannot move the pointer out of the window.
    fireEvent.pointerLeave(document.documentElement);
    await wait(500);
    expect(tooltip().hidden).toBe(true);
  });

  it("closes when the pointer rests just past its mark, no closer to the tooltip", async () => {
    show();
    // The plot cuts the lower mark off at its bottom edge.
    const plot = document.querySelector("svg")!.getBoundingClientRect();
    const body = document.body.getBoundingClientRect();
    const at = (y: number) => ({
      position: { x: plot.x + 50 - body.x, y: plot.bottom + y - body.y },
    });
    await act(async () => userEvent.hover(document.body, at(-2)));
    expect(tooltip().textContent).toBe("Item: Lower, Count: 1");
    await act(async () => userEvent.hover(document.body, at(4)));
    await wait(500);
    expect(tooltip().hidden).toBe(true);
  });

  it("leaves no mark active after Escape on the way to the tooltip", async () => {
    show();
    await hover(mark("Lower"));
    const upper = mark("Upper").getBoundingClientRect();
    const body = document.body.getBoundingClientRect();
    const gap = { x: upper.x + 50 - body.x, y: upper.y - 20 - body.y };
    await act(async () => userEvent.hover(document.body, { position: gap }));
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(tooltip().hidden).toBe(true);
    await wait(500);
    expect(mark("Lower").hasAttribute("data-active")).toBe(false);
  });
});
