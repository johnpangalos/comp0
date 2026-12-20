import { ImageReview, ImageReviewComment } from "./image-review/index.js";
import { Profiler, useLayoutEffect } from "react";
import { expect, it, vi } from "vitest";
import { setup } from "../test/render.js";
import { Checkbox } from "./checkbox/Checkbox.js";
import { CheckboxGroup } from "./checkbox/CheckboxGroup.js";
import { GridList } from "./grid-list/GridList.js";
import { GridListItem } from "./grid-list/GridListItem.js";
import { Tree } from "./tree/Tree.js";
import { TreeGroup } from "./tree/TreeGroup.js";
import { TreeItem } from "./tree/TreeItem.js";
import { ToggleButton } from "./toggle-button/ToggleButton.js";
import { ToggleButtonGroup } from "./toggle-button/ToggleButtonGroup.js";
import { Autocomplete } from "./autocomplete/Autocomplete.js";
import { ListBox } from "./list-box/ListBox.js";
import { ListBoxOption } from "./list-box/ListBoxOption.js";
import { TextArea } from "./text-area/TextArea.js";

const items = ["first", "second", "third"];

it("keeps unchanged buttons out of an uncontrolled selection commit", async () => {
  const renders = new Set<string>();
  const { user, getByRole } = setup(
    <ToggleButtonGroup defaultValue="first">
      {items.map((value) => (
        <Profiler key={value} id={value} onRender={(id) => renders.add(id)}>
          <ToggleButton value={value}>{value}</ToggleButton>
        </Profiler>
      ))}
    </ToggleButtonGroup>,
  );
  renders.clear();
  await user.click(getByRole("button", { name: "second" }));
  expect(renders).toEqual(new Set(["first", "second"]));
  expect(getByRole("button", { pressed: true }).textContent).toBe("second");
});

it("keeps a rejected proposal out of the selection and allows retries", async () => {
  const onChange = vi.fn();
  const group = (value: string) => (
    <ToggleButtonGroup value={value} onChange={onChange}>
      {items.map((key) => (
        <ToggleButton key={key} value={key}>
          {key}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
  const { user, getByRole, rerender } = setup(group("first"));
  const button = getByRole("button", { name: "second" });
  await user.click(button);
  await user.click(button);
  expect(onChange.mock.calls).toEqual([["second"], ["second"]]);
  expect(getByRole("button", { pressed: true }).textContent).toBe("first");
  rerender(group("third"));
  expect(getByRole("button", { pressed: true }).textContent).toBe("third");
});

it("resets multiple selection and subsequent edits to the original defaults", async () => {
  const onChange = vi.fn();
  const { user, getByRole } = setup(
    <form>
      <CheckboxGroup defaultValue={["first"]} onChange={onChange}>
        {items.map((value) => (
          <Checkbox key={value} value={value}>
            {value}
          </Checkbox>
        ))}
      </CheckboxGroup>
      <button type="reset">Reset</button>
    </form>,
  );
  await user.click(getByRole("checkbox", { name: "second" }));
  await user.click(getByRole("button", { name: "Reset" }));
  expect(getByRole("checkbox", { checked: true })).toBe(getByRole("checkbox", { name: "first" }));
  await user.click(getByRole("checkbox", { name: "third" }));
  expect(onChange.mock.calls).toEqual([[["first", "second"]], [["first", "third"]]]);
});

it("moves virtual focus between two options and clears the text area when its target disappears", async () => {
  const renders = new Set<string>();
  const search = (values: string[]) => (
    <Autocomplete>
      <TextArea aria-label="Search" />
      <ListBox aria-label="Results">
        {values.map((value) => (
          <Profiler key={value} id={value} onRender={(id) => renders.add(id)}>
            <ListBoxOption value={value}>{value}</ListBoxOption>
          </Profiler>
        ))}
      </ListBox>
    </Autocomplete>
  );
  const { user, getByRole, rerender } = setup(search(items));
  const input = getByRole("textbox");
  await user.click(input);
  await user.keyboard("{ArrowDown}");
  renders.clear();
  await user.keyboard("{ArrowDown}");
  expect(renders).toEqual(new Set(["first", "second"]));
  expect(input.getAttribute("aria-activedescendant")).toBe(
    getByRole("option", { name: "second" }).id,
  );
  rerender(search(["first", "third"]));
  expect(input.hasAttribute("aria-activedescendant")).toBe(false);
});

it("keeps subscribers when a parent recreates the same selection and commits changed values before child effects", () => {
  const renders = vi.fn();
  const observations: string[] = [];
  function ReadSelection({ value }: { value: string }) {
    useLayoutEffect(() => {
      const field = document.querySelector<HTMLInputElement>("input:checked");
      observations.push(value + "/" + field?.value);
    }, [value]);
    return null;
  }
  const boxes = (
    <Profiler id="boxes" onRender={renders}>
      {items.map((value) => (
        <Checkbox key={value} value={value}>
          {value}
        </Checkbox>
      ))}
    </Profiler>
  );
  const group = (value: string) => (
    <CheckboxGroup value={[value]}>
      {boxes}
      <ReadSelection value={value} />
    </CheckboxGroup>
  );
  const { rerender } = setup(group("first"));
  renders.mockClear();
  rerender(group("first"));
  expect(renders).not.toHaveBeenCalled();
  observations.length = 0;
  rerender(group("third"));
  expect(observations).toEqual(["third/third"]);
});

it("selects a grid row without rendering unrelated rows", async () => {
  const renders = vi.fn();
  const { user, getByText, container } = setup(
    <GridList aria-label="Files" defaultValue="first">
      <GridListItem value="first">first</GridListItem>
      <GridListItem value="second">second</GridListItem>
      <Profiler id="other" onRender={renders}>
        <GridListItem value="third">third</GridListItem>
      </Profiler>
    </GridList>,
  );
  renders.mockClear();
  await user.click(getByText("second"));
  expect(renders).not.toHaveBeenCalled();
  expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  expect(container.querySelector('[aria-selected="true"]')).toBe(document.activeElement);
});

it("expands a folder without rendering the adjacent branch", async () => {
  const renders = vi.fn();
  const { user, getByText, container } = setup(
    <Tree aria-label="Files">
      <TreeItem value="first">
        first
        <TreeGroup>
          <TreeItem value="a">A</TreeItem>
        </TreeGroup>
      </TreeItem>
      <Profiler id="other" onRender={renders}>
        <TreeItem value="second">
          second
          <TreeGroup>
            <TreeItem value="b">B</TreeItem>
          </TreeGroup>
        </TreeItem>
      </Profiler>
    </Tree>,
  );
  renders.mockClear();
  await user.click(getByText("first"));
  expect(renders).not.toHaveBeenCalled();
  expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  expect(getByText("first").getAttribute("aria-expanded")).toBe("true");
  expect(getByText("second").getAttribute("aria-expanded")).toBe("false");
});

it("commits controlled button selection before child layout effects and refreshes handlers", async () => {
  const observations: string[] = [];
  function ReadButton({ value }: { value: string }) {
    useLayoutEffect(() => {
      observations.push(value + "/" + document.querySelector('[aria-pressed="true"]')?.textContent);
    }, [value]);
    return null;
  }
  const first = vi.fn();
  const latest = vi.fn();
  const buttons = (value: string, change: (selected: boolean) => void) => (
    <ToggleButtonGroup value={value}>
      {items.map((key) => (
        <ToggleButton key={key} value={key} onChange={change}>
          {key}
        </ToggleButton>
      ))}
      <ReadButton value={value} />
    </ToggleButtonGroup>
  );
  const { rerender, user, getByRole } = setup(buttons("first", first));
  observations.length = 0;
  rerender(buttons("second", latest));
  expect(observations).toEqual(["second/second"]);
  await user.click(getByRole("button", { name: "third" }));
  expect(latest).toHaveBeenCalledWith(true);
  expect(first).not.toHaveBeenCalled();
});

it("updates only the selected review comments and respects an explicit null selection", async () => {
  const renders = new Set<string>();
  const comments = items.map((value) => (
    <Profiler key={value} id={value} onRender={(id) => renders.add(id)}>
      <ImageReviewComment value={value}>{value}</ImageReviewComment>
    </Profiler>
  ));
  const { user, rerender, getByRole, queryByRole } = setup(
    <ImageReview defaultValue="first">{comments}</ImageReview>,
  );
  renders.clear();
  await user.click(getByRole("button", { name: "second" }));
  expect(renders).toEqual(new Set(["first", "second"]));
  expect(getByRole("button", { pressed: true }).textContent).toBe("second");
  rerender(<ImageReview value={null}>{comments}</ImageReview>);
  await user.click(getByRole("button", { name: "third" }));
  expect(queryByRole("button", { pressed: true })).toBeNull();
  rerender(<ImageReview value="third">{comments}</ImageReview>);
  expect(getByRole("button", { pressed: true }).textContent).toBe("third");
});
