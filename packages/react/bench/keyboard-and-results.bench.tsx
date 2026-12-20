import { expect, it } from "vitest";
import {
  Autocomplete,
  Inventory,
  InventoryItem,
  SearchField,
  SearchFieldInput,
  ListBoxOption,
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

  const search = mountMeasured();
  const results = (
    <ListBox aria-label="Results">
      {keys.map((key) => (
        <ListBoxOption key={key} value={key}>
          {key}
        </ListBoxOption>
      ))}
    </ListBox>
  );
  const query = (inputValue: string) =>
    search.render(
      <Autocomplete inputValue={inputValue}>
        <SearchField>
          <SearchFieldInput aria-label="Search" />
        </SearchField>
        {results}
      </Autocomplete>,
    );
  query("");
  const externalSearch = query("0");
  const input = search.container.querySelector("input")!;
  expect(input.value).toBe("0");
  input.focus();
  const suggestions = search.measure(() => {
    for (let i = 0; i < 10; i++) keyDown(input, "ArrowDown");
  });
  expect(search.container.querySelector("[data-active]")?.textContent).toBe(keys[9]);
  search.unmount();

  const inventory = mountMeasured();
  const wide = { value: "header", row: 1, column: 1, columnSpan: 100, rowSpan: 1 };
  const cards = keys.map((value, i) => ({
    value,
    row: 2 + Math.floor(i / 100),
    column: (i % 100) + 1,
    columnSpan: 1,
    rowSpan: 1,
  }));
  const items = [wide, ...cards].map(({ value }) => (
    <InventoryItem key={value} value={value}>
      {value}
    </InventoryItem>
  ));
  const place = () =>
    inventory.render(
      <Inventory columns={100} rows={Math.ceil(size / 100) + 1} value={[wide, ...cards]}>
        {items}
      </Inventory>,
    );
  place();
  cards[0] = { ...cards[0]!, column: 2 };
  cards[1] = { ...cards[1]!, column: 1 };
  const mixedLayout = place();
  const first = inventory.container.querySelector<HTMLElement>('[data-column="1"][data-row="2"]')!;
  expect(first.textContent).toBe(keys[1]);
  inventory.measure(() => first.focus());
  const cardArrow = inventory.measure(() => keyDown(first, "ArrowRight"));
  expect(document.activeElement?.textContent).toBe(keys[0]);
  inventory.unmount();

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
  select([keys[0]!]);
  const sameTags = select([keys[0]!]);
  const changeTag = select([keys[1]!]);
  expect(picker.container.querySelector('[role="option"]')?.textContent).toBe(keys[0]);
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
  return {
    navigate,
    exit,
    reorder,
    externalSearch,
    suggestions,
    mixedLayout,
    cardArrow,
    sameTags,
    changeTag,
    replace,
    blocked,
  };
}
it(
  "measures toolbar navigation, wrapped feed, search results, inventory, tag replacement and restricted moves",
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
    report(
      "Toolbar (ten arrows), Feed exit and reversal, Autocomplete, Inventory, TagPicker, GridList",
      rows,
    );
  },
);
