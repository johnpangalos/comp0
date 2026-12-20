import { expect, it } from "vitest";
import {
  ListBox,
  TagPicker,
  TagPickerOption,
  ToggleButton,
  ToggleButtonGroup,
  TreeGrid,
  TreeGridCell,
  TreeGridRow,
  TreeGridRowGroup,
} from "../src/index.js";
import { median, mountMeasured, report, type Row } from "./measure.js";

function sample(size: number) {
  const values = Array.from({ length: size }, (_, i) => "item-" + i);
  const picker = mountMeasured();
  const results = (prefix: string) =>
    picker.render(
      <TagPicker>
        <ListBox aria-label="Results">
          {values.map((value) => (
            <TagPickerOption key={prefix + value} value={prefix + value}>
              {prefix + value}
            </TagPickerOption>
          ))}
        </ListBox>
      </TagPicker>,
    );
  results("old-");
  const replace = results("new-");
  expect(picker.container.querySelector('[role="option"]')?.textContent).toBe("new-item-0");
  picker.unmount();

  const grid = mountMeasured();
  const columns = values.slice(0, 8);
  grid.render(
    <TreeGrid aria-label="Files">
      <TreeGridRowGroup>
        {values.map((value, i) => (
          <TreeGridRow key={value} value={value} parentValue={i % 2 ? values[i - 1] : undefined}>
            {columns.map((column) => (
              <TreeGridCell key={column}>{column}</TreeGridCell>
            ))}
          </TreeGridRow>
        ))}
      </TreeGridRowGroup>
    </TreeGrid>,
  );
  const folder = grid.container.querySelector<HTMLTableRowElement>('tr[aria-expanded="false"]')!;
  const expand = grid.measure(() => folder.click());
  expect(folder.getAttribute("aria-expanded")).toBe("true");
  const collapse = grid.measure(() => folder.click());
  expect(folder.getAttribute("aria-expanded")).toBe("false");
  grid.unmount();

  const group = mountMeasured();
  const select = (value: string) =>
    group.render(
      <ToggleButtonGroup value={value}>
        {values.map((key) => (
          <ToggleButton key={key} value={key}>
            {key}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>,
    );
  const mount = select(values[0]!);
  const change = select(values[1]!);
  expect(group.container.querySelector('[aria-pressed="true"]')?.textContent).toBe(values[1]);
  group.unmount();
  return { replace, expand, collapse, mount, change };
}

it(
  "measures replacement results, row expansion and controlled updates",
  { timeout: 120_000 },
  () => {
    const rows: Row[] = [];
    for (const size of [100, 500]) {
      const warmup = sample(size);
      const samples = Array.from({ length: 5 }, () => sample(size));
      for (const scenario of Object.keys(warmup) as (keyof typeof warmup)[]) {
        rows.push({ scenario, size, ...median(samples.map((result) => result[scenario])) });
      }
    }
    report("TagPicker, eight-column TreeGrid and controlled ToggleButtonGroup", rows);
  },
);
