import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { OpenToCloseChart, OpenToCloseChartPlot, OpenToCloseChartRange } from "./index.js";

const values = [
  { x: 1, open: 98, close: 104 },
  { x: 2, open: 104, close: 101 },
  { x: 3, open: 101, close: 110 },
];
const plot = "Open-to-close chart showing three trading days";
const marks = [
  "Trading day: Day 1, Open: $98, Close: $104",
  "Trading day: Day 2, Open: $104, Close: $101",
  "Trading day: Day 3, Open: $101, Close: $110",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <OpenToCloseChart
      values={values}
      xLabel="Trading day"
      yLabel="Share price"
      formatX={(value) => `Day ${value}`}
      formatY={(value) => `$${value}`}
    >
      <ChartTitle>Opening to closing price</ChartTitle>
      <OpenToCloseChartPlot aria-label={plot}>
        {(range) => (
          <OpenToCloseChartRange range={range}>
            <path d="M0 0h1v1z" />
          </OpenToCloseChartRange>
        )}
      </OpenToCloseChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </OpenToCloseChart>,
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

describe("open to close chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Opening to closing price");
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
    expect(spoken).toContain("table, Opening to closing price");
    const wanted = [
      "columnheader, Trading day",
      "columnheader, Open",
      "columnheader, Close",
      "rowheader, Day 1",
      "cell, $98",
      "cell, $104",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
