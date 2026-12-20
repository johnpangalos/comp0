import { Profiler, act } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, setup } from "../../test/render.js";
import { GroupedLists, fireDrag, press } from "../../test/grid-list-fixtures.js";
import { GridList } from "./GridList.js";
import { GridListItem } from "./GridListItem.js";
import { GridListMoveButton } from "./GridListMoveButton.js";
import {
  GridListReorderGroup,
  type GridListMove,
  type GridListOrder,
} from "./GridListReorderGroup.js";

describe("grid list reorder group move controls", () => {
  it("keeps other move buttons enabled throughout a synchronously accepted transfer", async () => {
    const { container, user } = setup(
      <GroupedLists initial={{ todo: ["a", "b"], done: [] }} spy={vi.fn()} />,
    );
    const [move, other] = container.querySelectorAll<HTMLButtonElement>(
      "[data-comp0='grid-list-move-button']",
    );
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => changes.push(...records));
    observer.observe(other!, { attributeFilter: ["aria-disabled", "disabled"] });
    try {
      await user.click(move!);
      expect(container.querySelector("[aria-label='done'] [data-value='a']")).toBeTruthy();
      expect(other!.isConnected).toBe(true);
      expect([...changes, ...observer.takeRecords()]).toHaveLength(0);
    } finally {
      observer.disconnect();
    }
  });

  it("accepts a drop on an empty list and exposes its root preview", () => {
    const spy = vi.fn();
    const { container } = render(
      <GroupedLists initial={{ todo: ["design"], done: [] }} spy={spy} />,
    );
    const source = container.querySelector<HTMLElement>("[data-value='design']")!;
    const destination = container.querySelector<HTMLElement>("[aria-label='done']")!;

    fireDrag(source.querySelector("[data-comp0='grid-list-drag-handle']")!, "dragstart");
    fireDrag(destination, "dragover");
    expect(destination.hasAttribute("data-drop-target")).toBe(true);
    fireDrag(destination, "drop");

    expect(spy).toHaveBeenLastCalledWith(
      { todo: [], done: ["design"] },
      {
        value: "design",
        from: { list: "todo", index: 0 },
        to: { list: "done", index: 0 },
        before: null,
      },
    );
    expect(destination.querySelector("[data-value='design']")).toBeTruthy();
  });

  it("provides a click and keyboard reachable move button instead of requiring a drag", async () => {
    const spy = vi.fn();
    const { container, user } = setup(
      <GroupedLists initial={{ todo: ["design"], done: [] }} spy={spy} />,
    );
    const button = container.querySelector<HTMLButtonElement>(
      "[data-comp0='grid-list-move-button']",
    )!;

    expect(button.getAttribute("aria-label")).toBe("Move to done: design");
    expect(button.disabled).toBe(false);
    await user.click(button);
    expect(spy).toHaveBeenLastCalledWith(
      { todo: [], done: ["design"] },
      expect.objectContaining({ value: "design", to: { list: "done", index: 0 } }),
    );
  });

  it("keeps wrapped visible text in the name and ignores decorative text", () => {
    const { getByRole } = render(
      <GridListReorderGroup value={{ todo: ["review"], done: [] }} onChange={() => {}}>
        <GridList name="todo" aria-label="To do">
          <GridListItem value="review" textValue="Review changes">
            Review changes
            <GridListMoveButton to="done">
              <span aria-hidden="true">→</span>
              <span>Move to done</span>
            </GridListMoveButton>
          </GridListItem>
        </GridList>
        <GridList name="done" aria-label="Done" />
      </GridListReorderGroup>,
    );
    expect(getByRole("button", { name: "Move to done: Review changes" })).toBeTruthy();
  });

  it("names each destination even when the button text is generic or contains only a substring", () => {
    const { getByRole } = render(
      <GridListReorderGroup
        value={{ todo: ["review"], done: [], archive: [], move: [] }}
        onChange={() => {}}
      >
        <GridList name="todo" aria-label="To do">
          <GridListItem value="review" textValue="Review changes">
            Review changes
            <GridListMoveButton to="done">Move</GridListMoveButton>
            <GridListMoveButton to="archive">Move</GridListMoveButton>
            <GridListMoveButton to="move">Remove</GridListMoveButton>
          </GridListItem>
        </GridList>
        <GridList name="done" aria-label="Done" />
        <GridList name="archive" aria-label="Archive" />
        <GridList name="move" aria-label="Move" />
      </GridListReorderGroup>,
    );
    expect(getByRole("button", { name: "Move: Review changes to Done" })).toBeTruthy();
    expect(getByRole("button", { name: "Move: Review changes to Archive" })).toBeTruthy();
    expect(getByRole("button", { name: "Remove: Review changes to Move" })).toBeTruthy();
  });

  it("keeps a disabled row stationary through its move button", async () => {
    const spy = vi.fn();
    const { container, user } = setup(
      <GroupedLists
        initial={{ todo: ["design"], done: [] }}
        spy={spy}
        disabledValues={["design"]}
      />,
    );
    const source = container.querySelector<HTMLElement>("[data-value='design']")!;
    const button = source.querySelector<HTMLButtonElement>("[data-comp0='grid-list-move-button']")!;

    expect(button.disabled).toBe(true);
    await user.click(button);
    await press(user, button, "{Enter}");
    await press(user, button, " ");

    expect(spy).not.toHaveBeenCalled();
    expect(source.closest("[aria-label='todo']")).toBeTruthy();
  });

  it("labels a move button from the resolved row label", () => {
    const { container } = render(
      <GridListReorderGroup value={{ todo: ["opaque-value"], done: [] }} onChange={() => {}}>
        <GridList name="todo" aria-label="To do" defaultValue="opaque-value">
          <GridListItem value="opaque-value">
            <span>Design task</span>
            <GridListMoveButton to="done" />
          </GridListItem>
        </GridList>
        <GridList name="done" aria-label="Completed work" />
      </GridListReorderGroup>,
    );

    expect(
      container.querySelector("[data-comp0='grid-list-move-button']")?.getAttribute("aria-label"),
    ).toBe("Move Design task to Completed work");
  });

  it("updates destination labels when their accessible names change in the DOM", async () => {
    const order = { todo: ["design"], done: [] as string[] };
    const { container } = setup(
      <>
        <span id="done-label">Completed work</span>
        <GridListReorderGroup value={order} onChange={() => {}}>
          <GridList name="todo" aria-label="To do">
            <GridListItem value="design" textValue="design">
              Design
              <GridListMoveButton to="done" />
            </GridListItem>
          </GridList>
          <GridList name="done" aria-labelledby="done-label" />
        </GridListReorderGroup>
      </>,
    );
    const moveButton = container.querySelector<HTMLButtonElement>(
      "[data-comp0='grid-list-move-button']",
    )!;
    const destination = container.querySelector<HTMLElement>("[aria-labelledby='done-label']")!;
    const label = container.querySelector<HTMLElement>("#done-label")!;
    expect(moveButton.getAttribute("aria-label")).toBe("Move design to Completed work");

    await act(async () => {
      label.textContent = "Shipped work";
      await Promise.resolve();
    });
    expect(moveButton.getAttribute("aria-label")).toBe("Move design to Shipped work");

    await act(async () => {
      destination.setAttribute("aria-label", "Archive");
      await Promise.resolve();
    });
    expect(moveButton.getAttribute("aria-label")).toBe("Move design to Shipped work");

    await act(async () => {
      destination.removeAttribute("aria-labelledby");
      await Promise.resolve();
    });
    expect(moveButton.getAttribute("aria-label")).toBe("Move design to Archive");
  });

  it("keeps Alt+Arrow reordering inside a grouped list", async () => {
    const spy = vi.fn();
    const { container, user } = setup(
      <GroupedLists initial={{ todo: ["one", "two"], done: [] }} spy={spy} />,
    );
    const first = container.querySelector<HTMLElement>("[data-value='one']")!;

    first.focus();
    await press(user, first, "{Alt>}{ArrowDown}{/Alt}");
    expect(spy).toHaveBeenLastCalledWith(
      { todo: ["two", "one"], done: [] },
      {
        value: "one",
        from: { list: "todo", index: 0 },
        to: { list: "todo", index: 1 },
        before: null,
      },
    );
  });

  it("vetoes grouped previews, drops, and move buttons with one policy", () => {
    const spy = vi.fn();
    const canMove = (_value: GridListOrder, move: GridListMove) => move.to.list !== "done";
    const { container } = render(
      <GroupedLists initial={{ todo: ["design"], done: [] }} spy={spy} canMove={canMove} />,
    );
    const source = container.querySelector<HTMLElement>("[data-value='design']")!;
    const destination = container.querySelector<HTMLElement>("[aria-label='done']")!;
    const button = source.querySelector<HTMLButtonElement>("[data-comp0='grid-list-move-button']")!;

    expect(button.disabled).toBe(true);
    fireDrag(source.querySelector("[data-comp0='grid-list-drag-handle']")!, "dragstart");
    fireDrag(destination, "dragover");
    expect(destination.hasAttribute("data-drop-target")).toBe(false);
    fireDrag(destination, "drop");
    expect(spy).not.toHaveBeenCalled();
  });
});

it("moves the preview between just the old and new targets without checking unrelated buttons", () => {
  const renders = new Set<string>();
  const order = { left: ["source"], right: ["first", "second", "third"] };
  const allowed = vi.fn(() => true);
  const { container } = setup(
    <GridListReorderGroup value={order} canMove={allowed} onChange={() => {}}>
      <GridList name="left" aria-label="Left">
        <GridListItem value="source" textValue="Source">
          Source
        </GridListItem>
      </GridList>
      <GridList name="right" aria-label="Right">
        {order.right.map((value) => (
          <Profiler key={value} id={value} onRender={(id) => renders.add(id)}>
            <GridListItem value={value} textValue={value}>
              {value}
              <GridListMoveButton to="left">Move</GridListMoveButton>
            </GridListItem>
          </Profiler>
        ))}
      </GridList>
    </GridListReorderGroup>,
  );
  const [source, first, second] = container.querySelectorAll<HTMLElement>("[role=row]");
  fireDrag(source!, "dragstart");
  fireDrag(first!, "dragover");
  expect(first!.dataset.dropPreview).toBe("Source");
  renders.clear();
  allowed.mockClear();
  fireDrag(second!, "dragover");
  expect(first!.hasAttribute("data-drop-preview")).toBe(false);
  expect(second!.dataset.dropPreview).toBe("Source");
  expect(renders).toEqual(new Set(["first", "second"]));
  expect(allowed).toHaveBeenCalledTimes(1);
  fireDrag(source!, "dragend");
  expect(container.querySelector("[data-drop-preview]")).toBeNull();
});

it("checks append permissions again when the order, guard or transaction changes", () => {
  const order = { left: ["a", "b"], right: [] };
  const list = (value: GridListOrder, pending = false, canMove?: () => boolean) => (
    <GridListReorderGroup value={value} pending={pending} canMove={canMove} onChange={() => {}}>
      <GridList name="left" aria-label="Left">
        <GridListItem value="a" textValue="A">
          <GridListMoveButton to="left">Append</GridListMoveButton>
        </GridListItem>
      </GridList>
    </GridListReorderGroup>
  );
  const { getByRole, rerender } = setup(list(order));
  const button = getByRole("button") as HTMLButtonElement;
  expect(button.disabled).toBe(false);
  rerender(list({ ...order, left: ["b", "a"] }));
  expect(button.disabled).toBe(true);
  rerender(list(order, true));
  expect(button.getAttribute("aria-disabled")).toBe("true");
  rerender(list(order, false, () => false));
  expect(button.disabled).toBe(true);
  rerender(list(order));
  expect(button.disabled).toBe(false);
  expect(button.tabIndex).toBe(-1);
});
