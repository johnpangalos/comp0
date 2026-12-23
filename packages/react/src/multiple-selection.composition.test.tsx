import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { setup } from "../test/render.js";
import { GridList, GridListItem, ListBox, ListBoxOption } from "./index.js";

const selected = (items: HTMLElement[]) =>
  items.filter((item) => item.getAttribute("aria-selected") === "true").map((item) => item.id);
const stops = (items: HTMLElement[]) =>
  items.filter((item) => item.tabIndex === 0).map((item) => item.id);

const families = [
  {
    name: "ListBox",
    role: "option",
    ui: (props: Partial<MultipleProps>) => (
      <ListBox aria-label="Fruit" type="multiple" {...props}>
        <ListBoxOption id="apple" value="apple">
          Apple
        </ListBoxOption>
        <ListBoxOption id="plum" value="plum">
          Plum
        </ListBoxOption>
        <ListBoxOption id="fig" value="fig">
          Fig
        </ListBoxOption>
      </ListBox>
    ),
  },
  {
    name: "GridList",
    role: "row",
    ui: (props: Partial<MultipleProps>) => (
      <GridList aria-label="Fruit" type="multiple" {...props}>
        <GridListItem id="apple" value="apple">
          Apple
        </GridListItem>
        <GridListItem id="plum" value="plum">
          Plum
        </GridListItem>
        <GridListItem id="fig" value="fig">
          Fig
        </GridListItem>
      </GridList>
    ),
  },
];
type MultipleProps = {
  value: string[];
  defaultValue: string[];
  onChange: (value: string[]) => void;
};

describe.each(families)('$name type="multiple"', ({ role, ui }) => {
  it("toggles items with the pointer and the keyboard while arrows only move focus", async () => {
    const onChange = vi.fn();
    const { user, getAllByRole, getByLabelText } = setup(ui({ defaultValue: ["plum"], onChange }));
    const items = getAllByRole(role);
    expect(getByLabelText("Fruit").getAttribute("aria-multiselectable")).toBe("true");
    expect(selected(items)).toEqual(["plum"]);

    await user.tab();
    expect(document.activeElement?.id).toBe("plum");
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement?.id).toBe("fig");
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(["plum", "fig"]);
    expect(selected(items)).toEqual(["plum", "fig"]);

    await user.click(items[1]!);
    expect(onChange).toHaveBeenLastCalledWith(["fig"]);
    expect(selected(items)).toEqual(["fig"]);
    // The stop stays on the item just toggled off.
    expect(stops(items)).toEqual(["plum"]);
  });

  it("leaves a controlled value to its owner", async () => {
    const onChange = vi.fn();
    const { user, getAllByRole } = setup(ui({ value: ["apple"], onChange }));
    const items = getAllByRole(role);
    await user.click(items[2]!);
    expect(onChange).toHaveBeenCalledWith(["apple", "fig"]);
    expect(selected(items)).toEqual(["apple"]);
    expect(stops(items)).toEqual(["fig"]);
  });

  it("follows a controlled value", async () => {
    function Controlled() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <>
          <button onClick={() => setValue(["apple", "fig"])}>Two</button>
          {ui({ value, onChange: setValue })}
        </>
      );
    }
    const { user, getAllByRole, getByText } = setup(<Controlled />);
    await user.click(getByText("Two"));
    expect(selected(getAllByRole(role))).toEqual(["apple", "fig"]);
  });

  it("renders the selection and one tab stop on the server", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(ui({ defaultValue: ["plum", "fig"] }));
    const items = [...container.querySelectorAll<HTMLElement>(`[role='${role}']`)];
    expect(selected(items)).toEqual(["plum", "fig"]);
    expect(stops(items)).toEqual(["plum"]);
  });
});
