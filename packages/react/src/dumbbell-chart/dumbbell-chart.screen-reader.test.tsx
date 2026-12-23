import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { DumbbellChart, DumbbellChartDumbbell, DumbbellChartPlot } from "./index.js";

async function start() {
  const view = setup(
    <DumbbellChart
      values={[
        { label: "Standard", start: 3, end: 8 },
        { label: "Express", start: 5, end: 11 },
      ]}
      categoryLabel="Service"
      valueLabel="Hours"
      formatValue={(value) => `${value}h`}
    >
      <ChartTitle>Delivery-time range</ChartTitle>
      <DumbbellChartPlot aria-label="Dumbbell chart comparing delivery time ranges">
        {(dumbbell) => (
          <DumbbellChartDumbbell dumbbell={dumbbell}>
            <line x1={dumbbell.startX} x2={dumbbell.endX} y1={dumbbell.y} y2={dumbbell.y} />
          </DumbbellChartDumbbell>
        )}
      </DumbbellChartPlot>
      <ChartDescription>Express spans the widest range.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </DumbbellChart>,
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

describe("dumbbell chart for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each service with both ends of its range", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Service: Standard, Hours Start: 3h, Hours End: 8h",
    );
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Service: Express, Hours Start: 5h, Hours End: 11h",
    );
    await user.keyboard("{ArrowUp}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Service: Standard, Hours Start: 3h, Hours End: 8h",
    );
  });

  it("reads the ranges and the data table", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toEqual(
      expect.arrayContaining([
        "group, Dumbbell chart comparing delivery time ranges",
        "image, Service: Standard, Hours Start: 3h, Hours End: 8h",
        "image, Service: Express, Hours Start: 5h, Hours End: 11h",
        "table, Delivery-time range",
        "columnheader, Service",
        "columnheader, Start",
        "columnheader, End",
        "row, Express 5h 11h",
      ]),
    );
    expect(spoken).not.toContain("Standard");
    expect(spoken.join("\n")).not.toContain("tooltip");
  });
});
