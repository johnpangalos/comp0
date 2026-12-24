import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { AreaChart, AreaChartPlot, AreaChartPoint } from "./index.js";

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
  for (let step = 0; step < 150; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()).startsWith("end of figure")) break;
  }
  return virtual.spokenPhraseLog();
}

describe("area chart for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each point with both axes as arrow keys reach it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q1, Active accounts: 12k");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q2, Active accounts: 24k");
    await user.keyboard("{End}");
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q3, Active accounts: 38k");
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q2, Active accounts: 24k");
    await user.keyboard("{Home}");
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q1, Active accounts: 12k");
  });

  it("reads the title, the plot, the description and the data table", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toEqual(
      expect.arrayContaining([
        "caption",
        "group, Area chart showing active accounts by quarter",
        "image, Quarter: Q1, Active accounts: 12k",
        "image, Quarter: Q3, Active accounts: 38k",
        "Active accounts grew every quarter.",
        "table, Active accounts",
        "columnheader, Quarter",
        "rowheader, Q2",
        "cell, 24k",
      ]),
    );
    // The axes repeat what the points and table say, and the tooltip is closed.
    expect(spoken).not.toContain("Q1");
    expect(spoken.join("\n")).not.toContain("tooltip");
  });
});
