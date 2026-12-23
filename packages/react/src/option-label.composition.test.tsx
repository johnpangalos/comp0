import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxPopover,
  Label,
  Select,
  SelectOption,
  SelectOptGroup,
  SelectPopover,
  SelectTrigger,
  SelectValue,
} from "./index.js";

function Plan({ value, name }: { value: string; name: string }) {
  return (
    <SelectOption value={value}>
      <b>{name}</b> <span aria-hidden="true">✓</span>
    </SelectOption>
  );
}

const select = (
  <Select defaultValue="pro">
    <Label>Plan</Label>
    <SelectTrigger>
      <SelectValue placeholder="Choose" />
    </SelectTrigger>
    <SelectPopover>
      <SelectOptGroup label="Plans">
        <Plan value="basic" name="Basic" />
        <Plan value="pro" name="Pro" />
      </SelectOptGroup>
    </SelectPopover>
  </Select>
);

const combobox = (
  <Combobox defaultValue="pro">
    <Label>Plan</Label>
    <ComboboxInput />
    <ComboboxPopover>
      <ComboboxOption value="pro">Professional</ComboboxOption>
    </ComboboxPopover>
  </Combobox>
);

async function hydrate(ui: React.ReactElement) {
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(ui);
  const html = container.cloneNode(true) as HTMLElement;
  const root = await act(async () => hydrateRoot(container, ui));
  return { container, html, root };
}

describe("selected labels before options register", () => {
  it("renders a wrapped option's label in server HTML and keeps it through hydration", async () => {
    const { container, html, root } = await hydrate(select);
    expect(html.querySelector("button")!.textContent).toBe("Pro");
    const ids = [...html.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(container.querySelector("button")!.textContent).toContain("Pro");
    expect(container.querySelectorAll("[role='option']")).toHaveLength(2);
    act(() => root.unmount());
  });

  it("renders the combobox option's text rather than its value", async () => {
    const { container, html, root } = await hydrate(combobox);
    expect(html.querySelector("input[role='combobox']")!.getAttribute("value")).toBe(
      "Professional",
    );
    expect(container.querySelector<HTMLInputElement>("input[role='combobox']")!.value).toBe(
      "Professional",
    );
    act(() => root.unmount());
  });

  it("renders the options once when no label is missing", () => {
    const html = renderToString(
      <Select defaultValue="pro">
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectPopover>
          <SelectOption value="pro">Pro</SelectOption>
        </SelectPopover>
      </Select>,
    );
    expect(html).not.toContain("<div hidden=");
  });
});
