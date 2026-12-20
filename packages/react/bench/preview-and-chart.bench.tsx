import { expect, it } from "vitest";
import {
  BarChart,
  BarChartPlot,
  ChartTable,
  GridList,
  GridListDragHandle,
  GridListItem,
  GridListMoveButton,
  GridListReorderGroup,
} from "../src/index.js";
import { keyDown, median, mountMeasured, report, type Row } from "./measure.js";

function sample(size: number) {
  const values = Array.from({ length: size }, (_, i) => "item-" + i);
  const order = { left: values.slice(0, size / 2), right: values.slice(size / 2) };
  const board = mountMeasured();
  const mount = board.render(
    <GridListReorderGroup value={order} onChange={() => {}}>
      {(["left", "right"] as const).map((name) => (
        <GridList key={name} name={name} aria-label={name}>
          {order[name].map((value) => (
            <GridListItem key={value} value={value} textValue={value}>
              {value}
              <GridListDragHandle />
              <GridListMoveButton to={name === "left" ? "right" : "left"}>Move</GridListMoveButton>
            </GridListItem>
          ))}
        </GridList>
      ))}
    </GridListReorderGroup>,
  );
  const handle = board.container.querySelector("button")!;
  board.measure(() => {
    handle.focus();
    keyDown(handle, "Enter");
  });
  const steps = Array.from({ length: 10 }, () => board.measure(() => keyDown(handle, "ArrowDown")));
  expect(board.container.querySelector("[data-drop-before]")?.getAttribute("data-value")).toBe(
    "item-11",
  );
  board.unmount();

  const chart = mountMeasured();
  const data = values.map((label, value) => ({ label, value }));
  const content = (
    <>
      <BarChartPlot aria-label="Amounts" />
      <ChartTable />
    </>
  );
  const draw = () =>
    chart.render(
      <BarChart values={data.slice()} categoryLabel="Item" valueLabel="Value">
        {content}
      </BarChart>,
    );
  draw();
  const copy = draw();
  data[0] = { label: values[0]!, value: 42 };
  const edit = draw();
  expect(chart.container.querySelector("td")?.textContent).toBe("42");
  chart.unmount();
  return { mount, preview: median(steps), copy, edit };
}

it("measures GridList keyboard previews and chart copies and edits", { timeout: 120_000 }, () => {
  const rows: Row[] = [];
  for (const size of [100, 500]) {
    const warmup = sample(size);
    const samples = Array.from({ length: 5 }, () => sample(size));
    for (const scenario of Object.keys(warmup) as (keyof typeof warmup)[]) {
      rows.push({ scenario, size, ...median(samples.map((result) => result[scenario])) });
    }
  }
  report("GridList board and BarChart", rows);
});
