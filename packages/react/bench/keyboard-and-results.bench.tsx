import { expect, it } from "vitest";
import {
  Feed,
  FeedArticle,
  Toolbar,
  GridList,
  GridListItem,
  GridListReorderGroup,
  GridListDragHandle,
  TagPicker,
  TagPickerOption,
  ListBox,
} from "../src/index.js";
import { keyDown, median, mountMeasured, report, type Row } from "./measure.js";

function sample(size: number) {
  const keys = Array.from({ length: size }, (_, i) => String(i).padStart(6, "0"));
  const bar = mountMeasured();
  bar.render(
    <Toolbar aria-label="Actions">
      {keys.map((k) => (
        <button key={k}>{k}</button>
      ))}
    </Toolbar>,
  );
  const buttons = bar.container.querySelectorAll("button");
  buttons[0]!.focus();
  const navigate = bar.measure(() => {
    for (let i = 0; i < 10; i++) keyDown(buttons[i]!, "ArrowRight");
  });
  expect(document.activeElement).toBe(buttons[10]);
  bar.unmount();

  const feed = mountMeasured();
  const rows = keys.map((k) => (
    <div key={k}>
      <FeedArticle>
        <button>{k}</button>
      </FeedArticle>
    </div>
  ));
  const draw = (items: typeof rows) =>
    feed.render(
      <>
        <Feed aria-label="Updates">{items}</Feed>
        <button>After</button>
      </>,
    );
  draw(rows);
  const article = feed.container.querySelector("article")!;
  article.focus();
  const exit = feed.measure(() =>
    article.dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", ctrlKey: true, bubbles: true, cancelable: true }),
    ),
  );
  expect(document.activeElement?.textContent).toBe("After");
  const reorder = draw([...rows].reverse());
  expect(feed.container.querySelector("article")?.getAttribute("aria-posinset")).toBe("1");
  feed.unmount();

  const picker = mountMeasured();
  const options = keys.map((k) => (
    <TagPickerOption key={k} value={k}>
      {k}
    </TagPickerOption>
  ));
  const select = (value: string[]) =>
    picker.render(
      <TagPicker value={value}>
        <ListBox aria-label="Tags">{options}</ListBox>
      </TagPicker>,
    );
  select(keys.slice(1));
  const replace = select(keys.slice(0, -1));
  expect(picker.container.querySelector('[role="option"]')?.textContent).toBe(keys.at(-1));
  picker.unmount();

  const grid = mountMeasured();
  let attempts = 0;
  grid.render(
    <GridListReorderGroup
      value={{ rows: keys }}
      onChange={() => {}}
      canMove={() => {
        attempts++;
        return false;
      }}
    >
      <GridList name="rows" aria-label="Rows">
        {keys.map((k) => (
          <GridListItem key={k} value={k} textValue={k}>
            {k}
            <GridListDragHandle />
          </GridListItem>
        ))}
      </GridList>
    </GridListReorderGroup>,
  );
  const handle = grid.container.querySelector("button")!;
  handle.focus();
  grid.measure(() => keyDown(handle, "Enter"));
  const blocked = grid.measure(() => keyDown(handle, "ArrowDown"));
  expect(attempts).toBe(size - 1);
  grid.unmount();
  return { navigate, exit, reorder, replace, blocked };
}
it(
  "measures toolbar navigation, wrapped feed, tag replacement and restricted moves",
  { timeout: 120_000 },
  () => {
    const rows: Row[] = [];
    for (const size of [100, 500]) {
      const warm = sample(size);
      const samples = Array.from({ length: 5 }, () => sample(size));
      for (const scenario of Object.keys(warm) as (keyof typeof warm)[]) {
        rows.push({ scenario, size, ...median(samples.map((s) => s[scenario])) });
      }
    }
    report("Toolbar (ten arrows), Feed exit and reversal, TagPicker, GridList", rows);
  },
);
