import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { HeatmapChart, HeatmapChartPlot, HeatmapChartCell } from "./index.js";

const values = [
  { x: "W1", y: "Mon", value: 0 },
  { x: "W1", y: "Tue", value: 1 },
  { x: "W2", y: "Mon", value: 4 },
  { x: "W2", y: "Tue", value: 6 },
];
const plot = "Contribution heatmap by weekday and week";
const marks = [
  "Week: W1, Weekday: Mon, Contributions: 0 contributions",
  "Week: W2, Weekday: Mon, Contributions: 4 contributions",
  "Week: W1, Weekday: Tue, Contributions: 1 contribution",
  "Week: W2, Weekday: Tue, Contributions: 6 contributions",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <HeatmapChart
      values={values}
      xLabel="Week"
      yLabel="Weekday"
      valueLabel="Contributions"
      formatValue={(value) => (value === 1 ? "1 contribution" : `${value} contributions`)}
    >
      <ChartTitle>Contribution activity</ChartTitle>
      <HeatmapChartPlot aria-label={plot}>
        {(cell) => (
          <HeatmapChartCell cell={cell}>
            <path d="M0 0h1v1z" />
          </HeatmapChartCell>
        )}
      </HeatmapChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </HeatmapChart>,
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

describe("heatmap chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Contribution activity");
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
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[3]}`);
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[2]}`);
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
    expect(spoken).toContain("table, Contribution activity");
    const wanted = [
      "columnheader, Weekday",
      "columnheader, W1",
      "columnheader, W2",
      "rowheader, Mon",
      "cell, 0 contributions",
      "cell, 4 contributions",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
