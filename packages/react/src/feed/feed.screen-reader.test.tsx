import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Feed, FeedArticle } from "./index.js";

const stories = [
  ["soup", "Roasted tomato soup"],
  ["salad", "Charred corn salad"],
  ["stew", "Smoky bean stew"],
] as const;

async function start(busy?: boolean) {
  const view = setup(
    <>
      <button type="button">Refresh stories</button>
      <Feed aria-label="Recipe stories" total={12} busy={busy}>
        {stories.map(([id, title]) => (
          <FeedArticle key={id} aria-labelledby={id}>
            <h3 id={id}>{title}</h3>
            <p>A weeknight classic.</p>
          </FeedArticle>
        ))}
      </Feed>
      <button type="button">Load older stories</button>
    </>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("feed for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each article's title and position as PageDown and PageUp move", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "article, Roasted tomato soup, position 1, set size 12",
    );
    await user.keyboard("{PageDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "article, Charred corn salad, position 2, set size 12",
    );
    await user.keyboard("{PageUp}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "article, Roasted tomato soup, position 1, set size 12",
    );
  });

  it("says where focus lands when Ctrl+End and Ctrl+Home leave the feed", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{Control>}{End}{/Control}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Load older stories");
    await user.tab({ shift: true });
    await user.keyboard("{Control>}{Home}{/Control}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Refresh stories");
  });

  it("reads the named feed and its articles in order", async () => {
    await start();
    for (let step = 0; step < 14; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("feed, Recipe stories");
    expect(spoken).toContain("heading, Roasted tomato soup, level 3");
    expect(spoken).toContain("article, Charred corn salad, position 2, set size 12");
  });

  it("says the feed is busy while it loads", async () => {
    await start(true);
    for (let step = 0; step < 4; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain("feed, Recipe stories, busy");
  });
});
