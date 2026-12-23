import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { CandlestickChart, CandlestickChartPlot, CandlestickChartCandle } from "./index.js";

const values = [
  { x: 1, open: 184, high: 192, low: 181, close: 190 },
  { x: 2, open: 190, high: 194, low: 186, close: 188 },
  { x: 3, open: 188, high: 197, low: 187, close: 195 },
];
const plot = "Candlestick chart showing three days of share prices";
const marks = [
  "Trading day: Day 1, Open: $184, High: $192, Low: $181, Close: $190",
  "Trading day: Day 2, Open: $190, High: $194, Low: $186, Close: $188",
  "Trading day: Day 3, Open: $188, High: $197, Low: $187, Close: $195",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <CandlestickChart
      values={values}
      xLabel="Trading day"
      yLabel="Share price"
      formatX={(value) => `Day ${value}`}
      formatY={(value) => `$${value}`}
    >
      <ChartTitle>Three-day share price</ChartTitle>
      <CandlestickChartPlot aria-label={plot}>
        {(candle) => (
          <CandlestickChartCandle candle={candle}>
            <path d="M0 0h1v1z" />
          </CandlestickChartCandle>
        )}
      </CandlestickChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </CandlestickChart>,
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

describe("candlestick chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Three-day share price");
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
    expect(spoken).toContain("table, Three-day share price");
    const wanted = [
      "columnheader, Trading day",
      "columnheader, Open",
      "columnheader, High",
      "columnheader, Low",
      "columnheader, Close",
      "rowheader, Day 1",
      "cell, $184",
      "cell, $192",
      "cell, $181",
      "cell, $190",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
