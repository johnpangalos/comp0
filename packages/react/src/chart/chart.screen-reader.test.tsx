import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { AreaChart, AreaChartPlot, AreaChartPoint } from "../area-chart/index.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "./index.js";

async function start() {
  const view = setup(
    <AreaChart
      values={[
        { x: 1, y: 12 },
        { x: 2, y: 24 },
        { x: 3, y: 38 },
      ]}
      xLabel="Quarter"
      yLabel="Active accounts"
      formatX={(value) => `Q${value}`}
      formatY={(value) => `${value}k`}
    >
      <ChartTitle>Active accounts</ChartTitle>
      <AreaChartPlot aria-label="Area chart showing active accounts by quarter">
        {({ areaPath, points }) => (
          <>
            <path aria-hidden="true" d={areaPath} />
            {points.map((point) => (
              <AreaChartPoint key={point.index} point={point}>
                <circle cx={point.x} cy={point.y} r="4" />
              </AreaChartPoint>
            ))}
          </>
        )}
      </AreaChartPlot>
      <ChartDescription>Active accounts grew every quarter.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </AreaChart>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

/** Reads the whole figure in order, as browsing with the arrow keys does. */
async function readAll() {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < 100; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()).startsWith("end of figure")) break;
  }
  return virtual.spokenPhraseLog();
}

describe("chart for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the title, description and data table around the plot, and no closed tooltip", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toEqual(
      expect.arrayContaining([
        "caption",
        "Active accounts",
        "paragraph",
        "Active accounts grew every quarter.",
        "table, Active accounts",
        "caption, Active accounts",
        "columnheader, Quarter",
        "columnheader, Active accounts",
        "row, Q3 38k",
      ]),
    );
    expect(spoken.join("\n")).not.toContain("tooltip");
  });

  it("reads the tooltip while a value holds focus, and not after Escape", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q1, Active accounts: 12k");
    expect(await readAll()).toContain("tooltip, Quarter: Q1, Active accounts: 12k");
    await user.keyboard("{Escape}");
    expect(document.activeElement).toBe(
      getByRole("img", { name: "Quarter: Q1, Active accounts: 12k" }),
    );
    await act(() => virtual.stop());
    await act(() => virtual.start({ container: document.body }));
    const spoken = await readAll();
    expect(spoken).toContain("image, Quarter: Q1, Active accounts: 12k");
    expect(spoken).not.toContain("tooltip");
  });

  it("changes nothing when a letter or digit is typed, on a value or elsewhere", async () => {
    const { user, getByRole } = await start();
    await user.keyboard("q2");
    expect(document.activeElement).toBe(document.body);
    await user.tab();
    await user.keyboard("q2a");
    expect(document.activeElement).toBe(
      getByRole("img", { name: "Quarter: Q1, Active accounts: 12k" }),
    );
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q1, Active accounts: 12k");
  });
});
