import { act } from "react";
import { page, userEvent } from "vitest/browser";
import { describe, expect, it, vi } from "vitest";
import { render } from "../../test/render.js";
import {
  Inventory,
  InventoryItem,
  InventoryMoveHandle,
  InventoryResizeHandle,
  type InventoryLayout,
} from "./index.js";

const layout: InventoryLayout = [
  { value: "revenue", column: 1, row: 1, columnSpan: 2, rowSpan: 1 },
];

function mount(as?: "span") {
  const onChange = vi.fn();
  const view = render(
    <Inventory
      aria-label="Dashboard"
      columns={4}
      rows={3}
      defaultValue={layout}
      onChange={onChange}
      style={{ width: 400, height: 300, gap: 0, margin: 0, padding: 0 }}
    >
      <InventoryItem value="revenue" textValue="Revenue">
        <InventoryMoveHandle as={as} role={as && "button"}>
          move
        </InventoryMoveHandle>
        <InventoryResizeHandle>size</InventoryResizeHandle>
      </InventoryItem>
    </Inventory>,
  );
  const list = page.getByRole("list", { name: "Dashboard" }).element();
  const handle = (name: string) => page.getByRole("button", { name }).element();
  const card = () => handle("Move Revenue").closest("li")!;
  const click = (element: Element, x?: number, y?: number) =>
    act(async () => userEvent.click(element, x === undefined ? {} : { position: { x, y: y! } }));
  return { ...view, onChange, list, handle, card, click };
}

describe("inventory with a single pointer", () => {
  it("moves a card by clicking its move handle and then a cell", async () => {
    const { handle, card, list, click, unmount } = mount();
    await click(handle("Move Revenue"));
    expect(document.activeElement).toBe(handle("Move Revenue"));
    await click(list, 250, 250);
    expect(card().dataset["column"]).toBe("3");
    expect(card().dataset["row"]).toBe("3");
    expect(card().hasAttribute("data-dragging")).toBe(false);
    await expect
      .element(page.getByRole("status"))
      .toHaveTextContent("Revenue moved to column 3, row 3.");
    unmount();
  });

  it("resizes a card by clicking its resize handle and then its last cell", async () => {
    const { handle, card, list, click, unmount } = mount();
    await click(handle("Resize Revenue"));
    await click(list, 350, 150);
    expect(card().dataset["columnSpan"]).toBe("4");
    expect(card().dataset["rowSpan"]).toBe("2");
    expect(card().hasAttribute("data-resizing")).toBe(false);
    unmount();
  });

  it("finishes on a second click of the handle and ignores later clicks on the grid", async () => {
    const { handle, card, list, click, onChange, unmount } = mount();
    await click(handle("Move Revenue"));
    await click(handle("Move Revenue"));
    expect(handle("Move Revenue").hasAttribute("data-dragging")).toBe(false);
    await click(list, 250, 250);
    expect(card().dataset["column"]).toBe("1");
    expect(onChange).not.toHaveBeenCalled();
    unmount();
  });

  it("waits for the next click after a click on a handle that is not a button element", async () => {
    const { handle, card, list, click, unmount } = mount("span");
    await click(handle("Move Revenue"));
    expect(card().hasAttribute("data-dragging")).toBe(true);
    await click(list, 250, 250);
    expect(card().dataset["column"]).toBe("3");
    unmount();
  });
});
