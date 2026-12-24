import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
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
});
