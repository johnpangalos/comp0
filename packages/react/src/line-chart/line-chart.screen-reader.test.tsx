import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { LineChart, LineChartPlot, LineChartPoint } from "./index.js";

const values = [
  { x: 1, y: 18 },
  { x: 2, y: 31 },
  { x: 3, y: 27 },
];
const plot = "Line chart showing quarterly revenue";
const marks = [
  "Quarter: Q1, Revenue: $18k",
  "Quarter: Q2, Revenue: $31k",
  "Quarter: Q3, Revenue: $27k",
];

let container: HTMLElement;

async function start() {
  const view = setup(
    <LineChart
      values={values}
      xLabel="Quarter"
      yLabel="Revenue"
      formatX={(value) => `Q${value}`}
      formatY={(value) => `$${value}k`}
    >
      <ChartTitle>Quarterly revenue</ChartTitle>
      <LineChartPlot aria-label={plot}>
        {({ path, points }) => (
          <>
            <path aria-hidden="true" d={path} />
            {points.map((point) => (
              <LineChartPoint key={point.index} point={point}>
                <circle cx={point.x} cy={point.y} r="4" />
              </LineChartPoint>
            ))}
          </>
        )}
      </LineChartPlot>
      <ChartDescription>What the chart shows.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </LineChart>,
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

describe("line chart for a screen reader", () => {
  afterEach(async () => {
    await virtual.clearSpokenPhraseLog();
    await act(() => virtual.stop());
  });

  it("reads the title, the named plot and each value, and none of the drawing", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("Quarterly revenue");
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
    expect(spoken).toContain("table, Quarterly revenue");
    const wanted = [
      "columnheader, Quarter",
      "columnheader, Revenue",
      "rowheader, Q1",
      "cell, $18k",
    ];
    const cells = spoken.filter((phrase) => wanted.includes(phrase));
    expect(cells.slice(0, wanted.length)).toEqual(wanted);
  });
});
