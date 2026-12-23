import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Tree, TreeGroup, TreeItem } from "./index.js";

const onChange = vi.fn();

async function start() {
  const view = setup(
    <>
      <button type="button">Before</button>
      <Tree aria-label="Project files" defaultValue="README.md" onChange={onChange}>
        <TreeItem value="src" textValue="src">
          <span>src</span>
          <TreeGroup>
            <TreeItem value="index.ts">
              <span>index.ts</span>
            </TreeItem>
          </TreeGroup>
        </TreeItem>
        <TreeItem value="README.md">
          <span>README.md</span>
        </TreeItem>
      </Tree>
    </>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read() {
  await act(() => virtual.clearSpokenPhraseLog());
  for (let step = 0; step < 20; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()) === "end of document") break;
  }
  return virtual.spokenPhraseLog();
}

// The virtual reader puts a group's rows into its parent item's name; Chromium leaves them out
// and names the item "src".
const readme = "treeitem, README.md, level 1, position 2, selected, set size 2";

describe("tree for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    onChange.mockClear();
  });

  it("reads the tree's name, each item's level and position, and no row of a closed group", async () => {
    await start();
    const spoken = await read();
    expect(spoken).toContain("tree, Project files, orientated vertically");
    expect(spoken).toContain("treeitem, src, not expanded, level 1, position 1, set size 2");
    expect(spoken).toContain(readme);
    expect(spoken).not.toContain("index.ts");
  });

  it("says an item expanded and reads its rows with level and position", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowUp}{ArrowRight}");
    const spoken = await read();
    expect(spoken).toContain("treeitem, index.ts, level 2, position 1, set size 1");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "treeitem, index.ts, level 2, position 1, set size 1",
    );
  });

  it("changes nothing when focus lands, and moves by letter only while focus is inside", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("s");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Before");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(readme);
    await user.keyboard("s");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "treeitem, src, not expanded, level 1, position 1, set size 2",
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it("says an item is selected once Enter chooses it", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowUp}{Enter}");
    expect(await read()).toContain(
      "treeitem, src, not expanded, level 1, position 1, selected, set size 2",
    );
  });
});
