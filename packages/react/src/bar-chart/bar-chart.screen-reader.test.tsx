import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { BarChart, BarChartPlot, BarChartBar } from "./index.js";

const values = [
  { label: "Reliability", value: 96 },
  { label: "Accessibility", value: 91 },
  { label: "Rendering", value: 78 },
];
const plot = "Horizontal bar chart comparing performance against target";
const marks = [
  "Measure: Reliability, Target met: 96%",
  "Measure: Accessibility, Target met: 91%",
  "Measure: Rendering, Target met: 78%",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <BarChart
      values={values}
      categoryLabel="Measure"
      valueLabel="Target met"
      formatValue={(value) => `${value}%`}
    >
      <ChartTitle>Performance against target</ChartTitle>
      <BarChartPlot aria-label={plot}>
        {(bar) => (
          <BarChartBar bar={bar}>
            <path d="M0 0h1v1z" />
          </BarChartBar>
        )}
      </BarChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </BarChart>,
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

describe("bar chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Performance against target");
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
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[1]}`);
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[2]}`);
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
    expect(spoken).toContain("table, Performance against target");
    const wanted = [
      "columnheader, Measure",
      "columnheader, Target met",
      "rowheader, Reliability",
      "cell, 96%",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
