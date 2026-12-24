import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { PieChart, PieChartLegend } from "./index.js";

afterEach(async () => {
  await act(() => virtual.stop());
});

it("reads the legend as a list of each source, its visits and its share", async () => {
  const { container } = setup(
    <PieChart
      values={[
        { label: "Direct", value: 4200 },
        { label: "Search", value: 3100 },
        { label: "Social", value: 2700 },
      ]}
      categoryLabel="Source"
      valueLabel="Visits"
      formatValue={(value) => value.toLocaleString("en-US")}
    >
      <PieChartLegend />
    </PieChart>,
  );
  await act(() => virtual.start({ container }));
  for (let step = 0; step < 8; step++) await act(() => virtual.next());
  const spoken = await virtual.spokenPhraseLog();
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
