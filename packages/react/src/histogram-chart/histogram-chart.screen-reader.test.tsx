import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { HistogramChart, HistogramChartBin, HistogramChartPlot } from "./index.js";

async function start() {
  const view = setup(
    <HistogramChart
      values={[180, 210, 230, 250, 270, 290, 310, 340, 380, 420, 480, 620]}
      valueLabel="Response time"
      frequencyLabel="Requests"
      formatValue={(value) => `${Math.round(value)} ms`}
    >
      <ChartTitle>API response-time distribution</ChartTitle>
      <HistogramChartPlot aria-label="Histogram showing response times" binCount={2}>
        {(bin) => (
          <HistogramChartBin bin={bin}>
            <rect x={bin.x} y={bin.y} width={bin.width} height={bin.height} />
          </HistogramChartBin>
        )}
      </HistogramChartPlot>
      <ChartDescription>Most requests were quick.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </HistogramChart>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

/** Reads the whole figure in order, as browsing with the arrow keys does. */
async function readAll() {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < 150; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()).startsWith("end of figure")) break;
  }
  return virtual.spokenPhraseLog();
}

describe("histogram chart for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each bin's range and count as arrow keys reach it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Response time: 180 ms to 400 ms, Requests: 9",
    );
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Response time: 400 ms to 620 ms, Requests: 3",
    );
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Response time: 180 ms to 400 ms, Requests: 9",
    );
  });

  it("reads the bins and a data table grouped the same way", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toEqual(
      expect.arrayContaining([
        "group, Histogram showing response times",
        "image, Response time: 180 ms to 400 ms, Requests: 9",
        "image, Response time: 400 ms to 620 ms, Requests: 3",
        "table, API response-time distribution",
        "columnheader, Response time",
        "columnheader, Requests",
        "row, 180 ms to 400 ms 9",
        "row, 400 ms to 620 ms 3",
      ]),
    );
    expect(spoken).not.toContain("Response time");
    expect(spoken.join("\n")).not.toContain("tooltip");
  });
});
