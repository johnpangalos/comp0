import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Tab, TabList, TabPanel, Tabs } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <Tabs defaultValue="preview">
      <TabList aria-label="Example">
        <Tab value="preview">Preview</Tab>
        <Tab value="code">Code</Tab>
        <Tab disabled value="notes">
          Notes
        </Tab>
      </TabList>
      <TabPanel value="preview">The rendered example</TabPanel>
      <TabPanel value="code">The source</TabPanel>
      <TabPanel value="notes">The notes</TabPanel>
    </Tabs>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("tabs for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the tab's name, selection and position when focus lands on it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "tab, Preview, selected, 1 control, position 1, set size 3",
    );
  });

  it("says the newly selected tab, and then its panel by the tab's name", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "tab, Code, selected, 1 control, position 2, set size 3",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("tabpanel, Code");
  });

  it("reads the list, its tabs and the open panel in order, and no closed panel", async () => {
    await start();
    for (let step = 0; step < 12; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("tablist, Example, orientated horizontally");
    expect(spoken).toContain("The rendered example");
    expect(spoken).not.toContain("The source");
  });

  it("changes no context when a tab receives focus or a letter is typed elsewhere", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.keyboard("c");
    expect(getByRole("tab", { name: "Preview" }).getAttribute("aria-selected")).toBe("true");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toContain("Preview, selected");
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });
});
