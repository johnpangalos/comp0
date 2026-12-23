import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { PieChart, PieChartLegend, PieChartPlot, PieChartSlice } from "./index.js";

const values = [
  { label: "Direct", value: 4200 },
  { label: "Search", value: 3100 },
  { label: "Social", value: 2700 },
];
const plot = "Pie chart showing traffic share by source";
const marks = [
  "Source: Direct, Visits: 4,200, 42.0%",
  "Source: Search, Visits: 3,100, 31.0%",
  "Source: Social, Visits: 2,700, 27.0%",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <PieChart
      values={values}
      categoryLabel="Source"
      valueLabel="Visits"
      formatValue={(value) => value.toLocaleString("en-US")}
    >
      <ChartTitle>Traffic by source</ChartTitle>
      <PieChartPlot aria-label={plot}>
        {(slice) => (
          <PieChartSlice slice={slice}>
            <path d={slice.path} />
          </PieChartSlice>
        )}
      </PieChartPlot>
      <PieChartLegend />
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </PieChart>,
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

describe("pie chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Traffic by source");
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
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[0]}`);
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
    expect(spoken).toContain("table, Traffic by source");
    const wanted = [
      "columnheader, Source",
      "columnheader, Visits",
      "rowheader, Direct",
      "cell, 4,200",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });

  it("reads the legend as a list of each source, its visits and its share", async () => {
    await start();
    const spoken = await readAll();
    const from = spoken.indexOf("list");
    // The virtual reader says each text node alone, so "%" is a phrase of its own here.
    expect(spoken.slice(from, from + 7)).toEqual([
      "list",
      "listitem, level 1, position 1, set size 3",
      "Direct",
      "4,200",
      "42.0",
      "%",
      "end of listitem, level 1, position 1, set size 3",
    ]);
  });
});
