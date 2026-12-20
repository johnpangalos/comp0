import { Profiler } from "react";
import { expect, it, vi } from "vitest";
import { setup } from "../test/render.js";
import { Checkbox } from "./checkbox/Checkbox.js";
import { CheckboxGroup } from "./checkbox/CheckboxGroup.js";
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
