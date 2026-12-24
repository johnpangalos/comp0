import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { GridList, GridListDragHandle, GridListItem } from "./index.js";
import { GroupedLists, ReorderableList } from "../../test/grid-list-fixtures.js";

describe("grid list click-to-place reordering", () => {
  it("moves a row by clicking its handle and then the destination row", async () => {
    const spy = vi.fn();
    const { container, user } = setup(
      <ReorderableList spy={spy} withHandle canReorder={(next) => next.at(-1) === "notes.txt"} />,
    );
    const row = (value: string) => container.querySelector<HTMLElement>(`[data-value='${value}']`)!;
    const handle = (value: string) =>
      row(value).querySelector<HTMLElement>("[data-comp0='grid-list-drag-handle']")!;
    const status = () => container.querySelector("[aria-live]")?.textContent;

    await user.click(handle("report.pdf"));
    expect(row("report.pdf").hasAttribute("data-dragging")).toBe(true);
    await user.click(row("notes.txt"));
    expect(spy).not.toHaveBeenCalled();
    expect(status()).toBe("Cannot move report.pdf there.");

    await user.click(row("photos.zip"));
    expect(spy).toHaveBeenLastCalledWith(["photos.zip", "report.pdf", "notes.txt"]);
    expect(row("photos.zip").getAttribute("aria-selected")).toBe("false");

    await user.click(handle("report.pdf"));
    await user.click(row("photos.zip"));
    expect(spy).toHaveBeenLastCalledWith(["report.pdf", "photos.zip", "notes.txt"]);

    spy.mockClear();
    await user.click(handle("report.pdf"));
    await user.click(handle("report.pdf"));
    expect(status()).toBe("Cancelled moving report.pdf.");
    await user.click(handle("report.pdf"));
    await user.keyboard("{Escape}");
    await user.click(row("photos.zip"));
    expect(spy).not.toHaveBeenCalled();
  });

  it("calls the move off on a click or Escape outside the list", async () => {
    const spy = vi.fn();
    const { container, getByRole, user } = setup(
      <>
        <input aria-label="Search" />
        <ReorderableList spy={spy} withHandle />
      </>,
    );
    const row = (value: string) => container.querySelector<HTMLElement>(`[data-value='${value}']`)!;
    const handle = () =>
      row("report.pdf").querySelector<HTMLElement>("[data-comp0='grid-list-drag-handle']")!;

    await user.click(handle());
    await user.click(getByRole("textbox"));
    expect(row("report.pdf").hasAttribute("data-dragging")).toBe(false);

    await user.click(handle());
    await act(() => getByRole("textbox").focus());
    await user.keyboard("{Escape}");
    expect(container.querySelector("[aria-live]")?.textContent).toBe(
      "Cancelled moving report.pdf.",
    );
    await user.click(row("photos.zip"));
    expect(spy).not.toHaveBeenCalled();
  });

  it("calls the move off on a click outside every list of a group", async () => {
    const spy = vi.fn();
    const { container, getByRole, user } = setup(
      <>
        <button type="button">Elsewhere</button>
        <GroupedLists initial={{ todo: ["a", "b"], done: ["c"] }} spy={spy} />
      </>,
    );
    await user.click(
      container.querySelector("[data-value='a'] [data-comp0='grid-list-drag-handle']")!,
    );
    await user.click(getByRole("button", { name: "Elsewhere" }));
    await user.click(container.querySelector("[data-value='c']")!);
    expect(spy).not.toHaveBeenCalled();
  });

  it("places a row in another list, or at the end of one", async () => {
    const spy = vi.fn();
    const { container, user } = setup(
      <GroupedLists initial={{ todo: ["a", "b"], done: ["c"] }} spy={spy} />,
    );
    const handle = () =>
      container.querySelector<HTMLElement>(
        "[data-value='a'] [data-comp0='grid-list-drag-handle']",
      )!;

    await user.click(handle());
    await user.click(container.querySelector("[data-value='c']")!);
    expect(spy).toHaveBeenLastCalledWith(
      { todo: ["b"], done: ["a", "c"] },
      expect.objectContaining({ value: "a", to: { list: "done", index: 0 } }),
    );

    await user.click(handle());
    await user.click(container.querySelector("[aria-label='todo']")!);
    expect(spy).toHaveBeenLastCalledWith(
      { todo: ["b", "a"], done: ["c"] },
      expect.objectContaining({ value: "a", to: { list: "todo", index: 1 } }),
    );
  });

  it("calls the move off when its row is removed or disabled", async () => {
    const onReorder = vi.fn();
    const files = (names: string[], locked = false) => (
      <GridList aria-label="Files" onReorder={onReorder}>
        {names.map((name) => (
          <GridListItem key={name} value={name} textValue={name} disabled={locked && name === "b"}>
            <GridListDragHandle>Move</GridListDragHandle>
            {name}
          </GridListItem>
        ))}
      </GridList>
    );
    const { container, user, rerender } = setup(files(["a", "b", "c"]));
    const row = (value: string) => container.querySelector<HTMLElement>(`[data-value='${value}']`)!;

    await user.click(row("a").querySelector("button")!);
    rerender(files(["b", "c"]));
    expect(container.querySelector("[aria-live]")?.textContent).toBe("Cancelled moving a.");
    await user.click(row("c"));
    await user.click(row("b").querySelector("button")!);
    rerender(files(["b", "c"], true));
    expect(container.querySelector("[aria-live]")?.textContent).toBe("Cancelled moving b.");
    await user.click(row("c"));
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("places on a disabled row without running that row's onClick", async () => {
    const onClick = vi.fn();
    const onReorder = vi.fn();
    const { container, user } = setup(
      <GridList aria-label="Files" onReorder={onReorder}>
        <GridListItem value="a">
          <GridListDragHandle>Move</GridListDragHandle>a
        </GridListItem>
        <GridListItem value="b" disabled onClick={onClick}>
          b
        </GridListItem>
      </GridList>,
    );
    await user.click(container.querySelector("button")!);
    await user.click(container.querySelector("[data-value='b']")!);
    expect(onReorder).toHaveBeenLastCalledWith(["b", "a"]);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("does not place on a row whose icon handle is clicked", async () => {
    const onReorder = vi.fn();
    const { container, user } = setup(
      <GridList aria-label="Files" onReorder={onReorder}>
        {["a", "b"].map((name) => (
          <GridListItem key={name} value={name} textValue={name}>
            <GridListDragHandle>
              <svg />
            </GridListDragHandle>
            {name}
          </GridListItem>
        ))}
      </GridList>,
    );
    await user.click(container.querySelector("[data-value='a'] svg")!);
    await user.click(container.querySelector("[data-value='b'] svg")!);
    expect(onReorder).not.toHaveBeenCalled();
    expect(container.querySelector("[data-value='b']")!.hasAttribute("data-dragging")).toBe(true);
  });
});
