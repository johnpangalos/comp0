import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Button, Label } from "../index.js";
import { Tag, TagGroup, TagList } from "./index.js";

function Topics() {
  const [tags, setTags] = useState(["news", "sports", "arts"]);
  const [selected, setSelected] = useState(["news"]);
  const remove = (value: string) => {
    setTags((current) => current.filter((entry) => entry !== value));
  };
  return (
    <TagGroup as="div" value={selected} onChange={setSelected} onRemove={remove}>
      <Label>Topics</Label>
      <TagList>
        {tags.map((tag) => (
          <Tag key={tag} value={tag}>
            <span>{tag}</span>
            <Button aria-label={`Remove ${tag}`} onClick={() => remove(tag)}>
              <svg aria-hidden="true" />
            </Button>
          </Tag>
        ))}
      </TagList>
    </TagGroup>
  );
}

async function start() {
  const view = setup(<Topics />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("tag group for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the list by its label, with each tag's selection and remove button", async () => {
    await start();
    for (let step = 0; step < 14; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("grid, Topics, multi-selectable");
    expect(spoken).toContain("row, news, selected");
    expect(spoken).toContain("button, Remove news");
    expect(spoken).toContain("row, sports, not selected");
  });

  it("says a tag's new selection after Space", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("row, sports, not selected");
    await user.keyboard(" ");
    // The reader announces no attribute change, so leave the tag and come back.
    await user.keyboard("{ArrowLeft}{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("row, sports, selected");
  });

  it("says the neighbor after Delete removes a tag", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Delete}");
    expect(await virtual.lastSpokenPhrase()).toBe("row, sports, not selected");
  });

  it("says where focus lands after a remove button takes its tag away", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Remove sports" }));
    await expect.poll(() => virtual.lastSpokenPhrase()).toBe("row, news, selected");
    await user.click(getByRole("button", { name: "Remove news" }));
    await expect.poll(() => virtual.lastSpokenPhrase()).toBe("row, arts, not selected");
    await user.click(getByRole("button", { name: "Remove arts" }));
    await expect.poll(() => virtual.lastSpokenPhrase()).toBe("grid, Topics, multi-selectable");
  });

  it("changes nothing when a letter or Delete is typed with focus outside the tags", async () => {
    const { user, getByRole } = await start();
    await user.keyboard("n {Delete}{Backspace}");
    expect(getByRole("row", { name: "news" }).getAttribute("aria-selected")).toBe("true");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("row, news, selected");
  });
});
