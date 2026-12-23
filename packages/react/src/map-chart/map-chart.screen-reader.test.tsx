import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { MapChart, MapChartPlot, MapChartRegion } from "./index.js";

// Known gap, outside this family: nearestChartPoint (chart/chart-navigation.tsx) can leave a region
// that no chain of arrow keys reaches. The docs example's Alaska is one.
const values = [
  { id: "wa", label: "Washington — Democratic", value: 12 },
  { id: "or", label: "Oregon — Democratic", value: 8 },
  { id: "id", label: "Idaho — Republican", value: 4 },
];

const regions = [
  { id: "wa", d: "M0 0h10v8H0z", centerX: 5, centerY: 4 },
  { id: "or", d: "M0 8h10v8H0z", centerX: 5, centerY: 12 },
  { id: "id", d: "M10 4h8v12h-8z", centerX: 14, centerY: 11 },
];
const plot = "Map of illustrative state electoral votes by party";
const marks = [
  "US state: Washington — Democratic, Electoral votes: 12 electoral votes",
  "US state: Oregon — Democratic, Electoral votes: 8 electoral votes",
  "US state: Idaho — Republican, Electoral votes: 4 electoral votes",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <MapChart
      values={values}
      regionLabel="US state"
      valueLabel="Electoral votes"
      formatValue={(value) => `${value} electoral votes`}
    >
      <ChartTitle>Illustrative electoral map by state</ChartTitle>
      <MapChartPlot aria-label={plot} viewBox="0 0 30 20" regions={regions}>
        {(region) => (
          <MapChartRegion region={region}>
            <path d="M0 0h1v1z" />
          </MapChartRegion>
        )}
      </MapChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </MapChart>,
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

describe("map chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Illustrative electoral map by state");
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
    expect(spoken).toContain("table, Illustrative electoral map by state");
    const wanted = [
      "columnheader, US state",
      "columnheader, Electoral votes",
      "rowheader, Washington — Democratic",
      "cell, 12 electoral votes",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
