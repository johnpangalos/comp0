import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { StackedColumnChart, StackedColumnChartPlot, StackedColumnChartSegment } from "./index.js";

async function start() {
  const view = setup(
    <StackedColumnChart
      values={[
        {
          label: "Q1",
          segments: [
            { label: "Free", value: 44 },
            { label: "Pro", value: 18 },
          ],
        },
        {
          label: "Q2",
          segments: [
            { label: "Free", value: 52 },
            { label: "Pro", value: 24 },
          ],
        },
      ]}
      categoryLabel="Quarter"
      valueLabel="Signups"
      formatValue={(value) => `${value}k`}
    >
      <ChartTitle>Signups by plan</ChartTitle>
      <StackedColumnChartPlot aria-label="Stacked column chart showing signups by plan">
        {(segment) => (
          <StackedColumnChartSegment segment={segment}>
            <rect x={segment.x} y={segment.y} width={segment.width} height={segment.height} />
          </StackedColumnChartSegment>
        )}
      </StackedColumnChartPlot>
      <ChartDescription>Signups grew in the second quarter.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </StackedColumnChart>,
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

describe("stacked column chart for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the quarter, plan and count as arrow keys move across and up", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Quarter: Q1, Segment: Free, Signups: 44k",
    );
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Quarter: Q2, Segment: Free, Signups: 52k",
    );
    await user.keyboard("{ArrowUp}");
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q2, Segment: Pro, Signups: 24k");
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe("image, Quarter: Q1, Segment: Pro, Signups: 18k");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Quarter: Q1, Segment: Free, Signups: 44k",
    );
  });

  it("reads the segments and a data table with a total per quarter", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toEqual(
      expect.arrayContaining([
        "group, Stacked column chart showing signups by plan",
        "image, Quarter: Q1, Segment: Free, Signups: 44k",
        "image, Quarter: Q2, Segment: Pro, Signups: 24k",
        "table, Signups by plan",
        "columnheader, Free",
        "columnheader, Pro",
        "columnheader, Total",
        "row, Q1 44k 18k 62k",
      ]),
    );
    expect(spoken).not.toContain("Q1");
    expect(spoken.join("\n")).not.toContain("tooltip");
  });
});
