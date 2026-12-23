import { act } from "react";
import { userEvent } from "vitest/browser";
import { describe, expect, it } from "vitest";
import { render } from "../../test/render.js";
import { BarChart } from "../bar-chart/BarChart.js";
import { BarChartBar, BarChartPlot } from "../bar-chart/BarChartPlot.js";
import { ChartTooltip } from "../index.js";

describe("chart tooltip hover", () => {
  it("keeps a tooltip while the pointer crosses another mark to reach it", async () => {
    const { unmount } = render(
      <div style={{ padding: "150px" }}>
        <BarChart
          categoryLabel="Item"
          valueLabel="Count"
          values={[
            { label: "First", value: 1 },
            { label: "Second", value: 2 },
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
          <ChartTooltip offset={40} style={{ width: "100px", height: "40px" }} />
        </BarChart>
      </div>,
    );
    const marks = [...document.querySelectorAll<SVGGElement>("[data-comp0='bar-chart-bar']")];
    const lower = marks.find((mark) => mark.getBoundingClientRect().top > 200)!;
    const tooltip = () => document.querySelector<HTMLElement>("[role='tooltip']")!;

    await act(async () => userEvent.hover(lower));
    const text = tooltip().textContent;
    // Up through the other mark, which lies between this one and its tooltip.
    await act(async () => userEvent.hover(tooltip()));
    expect(tooltip().textContent).toBe(text);

    await act(async () => userEvent.keyboard("{Escape}"));
    expect(tooltip().hidden).toBe(true);
    unmount();
  });
});
