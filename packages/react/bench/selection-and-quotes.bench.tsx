import { expect, it } from "vitest";
import {
  Checkbox,
  CheckboxGroup,
  GridList,
  GridListItem,
  TextReview,
  TextReviewPassage,
  Tree,
  TreeGroup,
  TreeItem,
} from "../src/index.js";
import { median, mountMeasured, report, type Row } from "./measure.js";

function sample(size: number) {
  const values = Array.from({ length: size }, (_, i) => String(i));
  const grid = mountMeasured();
  const gridMount = grid.render(
    <GridList aria-label="Items">
      {values.map((value) => (
        <GridListItem key={value} value={value}>
          {value}
        </GridListItem>
      ))}
    </GridList>,
  );
  const row = grid.container.querySelectorAll<HTMLElement>('[role="row"]')[1]!;
  const select = grid.measure(() => row.click());
  expect(row.getAttribute("aria-selected")).toBe("true");
  grid.unmount();

  const tree = mountMeasured();
  const treeMount = tree.render(
    <Tree aria-label="Folders">
      {values.map((value) => (
        <TreeItem key={value} value={value}>
          {value}
          <TreeGroup>
            <TreeItem value={value + "-file"}>File</TreeItem>
          </TreeGroup>
        </TreeItem>
      ))}
    </Tree>,
  );
  const folder = tree.container.querySelector<HTMLElement>('[aria-expanded="false"]')!;
  const expand = tree.measure(() => folder.click());
  expect(folder.getAttribute("aria-expanded")).toBe("true");
  tree.unmount();

  const group = mountMeasured();
  const boxes = values.map((value) => (
    <Checkbox key={value} value={value}>
      {value}
    </Checkbox>
  ));
  const render = () => group.render(<CheckboxGroup value={["0"]}>{boxes}</CheckboxGroup>);
  render();
  const unchanged = render();
  group.unmount();

  // All anchors still identify the same word by its neighbors after a header shifts the text.
  const text = values
    .map((value) => "Project " + value + " has the budget for two more tasks in December. ")
    .join("");
  const annotations = Array.from(text.matchAll(/\bthe\b/g), ({ index: start }) => ({
    value: String(start),
    anchor: {
      exact: "the",
      start,
      end: start + 3,
      prefix: text.slice(Math.max(0, start - 32), start),
      suffix: text.slice(start + 3, start + 35),
    },
  }));
  const review = mountMeasured();
  const quotes = review.render(
    <TextReview annotations={annotations} value={null}>
      <TextReviewPassage>New header. {text}</TextReviewPassage>
    </TextReview>,
  );
  expect(CSS.highlights.get("comp0-text-review")?.size).toBe(size);
  const firstRange = CSS.highlights.get("comp0-text-review")!.values().next().value as Range;
  const rect = firstRange.getClientRects()[0]!;
  let clicked: string | null = null;
  const switchQuote = review.render(
    <TextReview
      annotations={annotations}
      value={annotations.at(-1)!.value}
      onChange={(value) => {
        clicked = value;
      }}
    >
      <TextReviewPassage>New header. {text}</TextReviewPassage>
    </TextReview>,
  );
  expect(CSS.highlights.get("comp0-text-review")?.size).toBe(size - 1);
  expect(CSS.highlights.get("comp0-text-review-active")?.size).toBe(1);
  const passage = review.container.querySelector('[data-comp0="text-review-passage"]')!;
  const clickQuote = review.measure(() => {
    passage.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
        detail: 1,
        clientX: rect.left + 2,
        clientY: rect.top + 2,
      }),
    );
  });
  expect(clicked).toBe(annotations[0]!.value);
  review.unmount();

  const edited = mountMeasured();
  const partial = edited.render(
    <TextReview annotations={annotations}>
      <TextReviewPassage>New header. {text.replaceAll("budget", "funding")}</TextReviewPassage>
    </TextReview>,
  );
  expect(CSS.highlights.get("comp0-text-review")?.size).toBe(size);
  edited.unmount();

  return {
    gridMount,
    select,
    treeMount,
    expand,
    unchanged,
    quotes,
    switchQuote,
    clickQuote,
    partial,
  };
}

it("measures selection, expansion and shifted quotes", { timeout: 120_000 }, () => {
  const rows: Row[] = [];
  for (const size of [100, 500]) {
    const warmup = sample(size);
    const samples = Array.from({ length: 5 }, () => sample(size));
    for (const scenario of Object.keys(warmup) as (keyof typeof warmup)[]) {
      rows.push({ scenario, size, ...median(samples.map((result) => result[scenario])) });
    }
  }
  report("GridList, Tree, unchanged CheckboxGroup and shifted TextReview", rows);
});
