import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { StackedBarChart, StackedBarChartPlot, StackedBarChartSegment } from "./index.js";

const values = [
  {
    label: "Online",
    segments: [
      { label: "New", value: 48 },
      { label: "Returning", value: 72 },
    ],
  },
  {
    label: "Retail",
    segments: [
      { label: "New", value: 34 },
      { label: "Returning", value: 51 },
    ],
  },
];
const plot = "Stacked horizontal bar chart comparing orders by channel and customer type";
const marks = [
  "Channel: Online, Segment: New, Orders: 48k",
  "Channel: Online, Segment: Returning, Orders: 72k",
  "Channel: Retail, Segment: New, Orders: 34k",
  "Channel: Retail, Segment: Returning, Orders: 51k",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <StackedBarChart
      values={values}
      categoryLabel="Channel"
      valueLabel="Orders"
      formatValue={(value) => `${value}k`}
    >
      <ChartTitle>Orders by channel and customer type</ChartTitle>
      <StackedBarChartPlot aria-label={plot}>
        {(segment) => (
          <StackedBarChartSegment segment={segment}>
            <path d="M0 0h1v1z" />
          </StackedBarChartSegment>
        )}
      </StackedBarChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </StackedBarChart>,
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

describe("stacked bar chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Orders by channel and customer type");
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
    expect(spoken).toContain("table, Orders by channel and customer type");
    const wanted = [
      "columnheader, Channel",
      "columnheader, New",
      "columnheader, Returning",
      "columnheader, Total",
      "rowheader, Online",
      "cell, 48k",
      "cell, 72k",
      "cell, 120k",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
