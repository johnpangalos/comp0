import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { TreeGrid, TreeGridCell, TreeGridColumn, TreeGridRow, TreeGridRowGroup } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
const onChange = vi.fn();

async function start(open: string[] = ["src"]) {
  const view = setup(
    <form>
      <input aria-label="Filter" />
      <TreeGrid aria-label="Project files" defaultOpen={open} onChange={onChange}>
        <TreeGridRowGroup as="thead">
          <TreeGridRow>
            <TreeGridColumn>Name</TreeGridColumn>
            <TreeGridColumn>Type</TreeGridColumn>
          </TreeGridRow>
        </TreeGridRowGroup>
        <TreeGridRowGroup>
          <TreeGridRow value="src">
            <TreeGridCell>
              <span aria-hidden="true">📁</span>src
            </TreeGridCell>
            <TreeGridCell>Folder</TreeGridCell>
          </TreeGridRow>
          <TreeGridRow value="index" parentValue="src">
            <TreeGridCell>index.ts</TreeGridCell>
            <TreeGridCell>File</TreeGridCell>
          </TreeGridRow>
          <TreeGridRow value="lock" disabled>
            <TreeGridCell>lock</TreeGridCell>
            <TreeGridCell>File</TreeGridCell>
          </TreeGridRow>
        </TreeGridRowGroup>
      </TreeGrid>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readAll() {
  for (let step = 0; step < 40; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

const srcRow = "row, src Folder, expanded, level 1, position 1, set size 2";
const indexRow = "row, index.ts File, level 2, position 1, set size 1";

describe("tree grid for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    onChange.mockClear();
    onSubmit.mockClear();
  });

  it("says a row's cells, level, position and whether it is open when focus lands on it", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(srcRow);
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(indexRow);
  });

  it("says each cell as the arrow keys move into and along a row", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("gridcell, src");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("gridcell, Folder");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("gridcell, File");
  });

  it("says a branch closed or open after an arrow key changes it", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowLeft}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "row, src Folder, not expanded, level 1, position 1, set size 2",
    );
    await user.keyboard("{ArrowRight}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(srcRow);
  });

  it("says a row is selected once Enter selects it", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "row, src Folder, expanded, level 1, position 1, selected, set size 2",
    );
  });

  it("reads the grid, its headers and the disabled row, but no icon", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("treegrid, Project files");
    expect(spoken).toContain("columnheader, Name");
    expect(spoken).toContain("row, lock File, disabled, level 1, position 2, set size 2");
    expect(spoken).toContain("gridcell, index.ts");
    expect(spoken.join(" ")).not.toContain("📁");
  });

  it("reads nothing from the rows of a closed branch", async () => {
    await start([]);
    const spoken = await readAll();
    expect(spoken).toContain("row, src Folder, not expanded, level 1, position 1, set size 2");
    expect(spoken.join(" ")).not.toContain("index.ts");
  });

  it("acts on no letter or digit typed in the grid or outside it", async () => {
    const { user, container } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.keyboard("s1?");
    expect(container.querySelector("[aria-selected]")).toBeNull();
    await user.tab();
    await user.keyboard("il1?*");
    expect(await virtual.lastSpokenPhrase()).toBe(srcRow);
    expect(onChange).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });
});
