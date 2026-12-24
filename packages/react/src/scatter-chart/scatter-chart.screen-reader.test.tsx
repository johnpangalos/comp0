import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { ScatterChart, ScatterChartPlot, ScatterChartPoint } from "./index.js";

// Known gap, outside this family: nearestChartPoint (chart/chart-navigation.tsx) never moves between
// two points at the same coordinates, so arrow keys can miss one of them.
const values = [
  { label: "Search", x: 3, y: 8 },
  { label: "Checkout", x: 7, y: 9 },
  { label: "Reporting", x: 8, y: 4 },
];
const plot = "Scatter chart comparing initiative impact and effort";
const marks = [
  "Search, Effort: 3/10, Impact: 8/10",
  "Checkout, Effort: 7/10, Impact: 9/10",
  "Reporting, Effort: 8/10, Impact: 4/10",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <ScatterChart
      values={values}
      xLabel="Effort"
      yLabel="Impact"
      formatX={(value) => `${value}/10`}
      formatY={(value) => `${value}/10`}
    >
      <ChartTitle>Initiative impact and effort</ChartTitle>
      <ScatterChartPlot aria-label={plot}>
        {(point) => (
          <ScatterChartPoint point={point}>
            <path d="M0 0h1v1z" />
          </ScatterChartPoint>
        )}
      </ScatterChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </ScatterChart>,
  );
  container = view.container;
  await act(() => virtual.start({ container }));
  return view;
}

/** Everything the reader says from the start of the chart to its end. */
async function readAll() {
  await act(() => virtual.stop());
  await act(() => virtual.start({ container }));
  for (let step = 0; step < 150; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()) === "end of figure") break;
  }
  return virtual.spokenPhraseLog();
}

describe("scatter chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Initiative impact and effort");
    const from = spoken.indexOf(`group, ${plot}`);
    expect(spoken.slice(from, from + marks.length + 2)).toEqual([
      `group, ${plot}`,
      ...marks.map((mark) => `image, ${mark}`),
      `end of group, ${plot}`,
    ]);
  });

  it("says each value that keys move focus to", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[0]}`);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[1]}`);
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[0]}`);
    await user.keyboard("{ArrowUp}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[1]}`);
  });

  it("reads the tooltip only while it is shown", async () => {
    const { user } = await start();
    const tooltip = `tooltip, ${marks[0]}`;
    expect(await readAll()).not.toContain(tooltip);
    await user.tab();
    expect(await readAll()).toContain(tooltip);
    await user.keyboard("{Escape}");
    const dismissed = await readAll();
    expect(dismissed).toContain(`image, ${marks[0]}`);
    expect(dismissed).not.toContain(tooltip);
  });

  it("reads the data as a table with column and row headers", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("table, Initiative impact and effort");
    const wanted = [
      "columnheader, Label",
      "columnheader, Effort",
      "columnheader, Impact",
      "rowheader, Search",
      "cell, 3/10",
      "cell, 8/10",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
