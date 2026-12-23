import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { BoxPlotChart, BoxPlotChartPlot, BoxPlotChartBox } from "./index.js";

const values = [
  { label: "Read", min: 90, q1: 120, median: 150, q3: 190, max: 280 },
  { label: "Write", min: 110, q1: 145, median: 180, q3: 230, max: 340 },
  { label: "Search", min: 70, q1: 100, median: 130, q3: 170, max: 250 },
];
const plot = "Box plot chart comparing response-time spread";
const marks = [
  "Operation: Read, Response time min: 90 ms, Response time first quartile: 120 ms, Response time median: 150 ms, Response time third quartile: 190 ms, Response time max: 280 ms",
  "Operation: Write, Response time min: 110 ms, Response time first quartile: 145 ms, Response time median: 180 ms, Response time third quartile: 230 ms, Response time max: 340 ms",
  "Operation: Search, Response time min: 70 ms, Response time first quartile: 100 ms, Response time median: 130 ms, Response time third quartile: 170 ms, Response time max: 250 ms",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <BoxPlotChart
      values={values}
      categoryLabel="Operation"
      valueLabel="Response time"
      formatValue={(value) => `${value} ms`}
    >
      <ChartTitle>Response-time spread</ChartTitle>
      <BoxPlotChartPlot aria-label={plot}>
        {(box) => (
          <BoxPlotChartBox box={box}>
            <path d="M0 0h1v1z" />
          </BoxPlotChartBox>
        )}
      </BoxPlotChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </BoxPlotChart>,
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

describe("boxplot chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Response-time spread");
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
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[2]}`);
    await user.keyboard("{ArrowLeft}");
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
    expect(spoken).toContain("table, Response-time spread");
    const wanted = [
      "columnheader, Operation",
      "columnheader, Min",
      "columnheader, Q1",
      "columnheader, Median",
      "columnheader, Q3",
      "columnheader, Max",
      "rowheader, Read",
      "cell, 90 ms",
      "cell, 120 ms",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
