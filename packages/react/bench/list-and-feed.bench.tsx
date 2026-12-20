import { expect, it } from "vitest";
import { Feed, FeedArticle, GridList, GridListDragHandle, GridListItem } from "../src/index.js";
import { median, mountMeasured, report, type Row } from "./measure.js";

function sample(size: number) {
  const values = Array.from({ length: size }, (_, i) => String(i));
  const grid = mountMeasured();
  const mount = grid.render(
    <GridList aria-label="Order" onReorder={() => {}}>
      {values.map((value) => (
        <GridListItem key={value} value={value} textValue={value}>
          {value}
          <GridListDragHandle />
        </GridListItem>
      ))}
    </GridList>,
  );
  expect(grid.container.querySelectorAll('[role="row"][tabindex="0"]')).toHaveLength(1);
  grid.unmount();

  const articles = values.map((value) => <FeedArticle key={value}>{value}</FeedArticle>);
  const append = (total?: number) => {
    const feed = mountMeasured();
    const draw = (count: number) =>
      feed.render(
        <Feed aria-label="Posts" total={total}>
          {articles.slice(0, count)}
        </Feed>,
      );
    draw(size - 1);
    const result = draw(size);
    const last = feed.container.querySelector("article:last-child")!;
    expect(last.getAttribute("aria-posinset")).toBe(String(size));
    expect(last.getAttribute("aria-setsize")).toBe(String(total ?? size));
    feed.unmount();
    return result;
  };
  return { mount, fixed: append(size + 10), inferred: append() };
}

it("measures GridList mount and Feed append", { timeout: 120_000 }, () => {
  const rows: Row[] = [];
  for (const size of [100, 1000]) {
    const warmup = sample(size);
    const samples = Array.from({ length: 5 }, () => sample(size));
    for (const scenario of Object.keys(warmup) as (keyof typeof warmup)[]) {
      rows.push({ scenario, size, ...median(samples.map((result) => result[scenario])) });
    }
  }
  report("GridList mount and Feed append", rows);
});
