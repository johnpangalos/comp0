import { Fragment, Profiler, act, useState, type ComponentProps } from "react";
import { describe, expect, it } from "vitest";
import { render, setup } from "../../test/render.js";
import { Feed, type FeedProps } from "./Feed.js";
import { FeedArticle } from "./FeedArticle.js";

function focus(element: HTMLElement) {
  act(() => {
    element.focus();
  });
}

function renderFeed(props: Partial<FeedProps> = {}) {
  const result = setup(
    <div>
      <button type="button">Refresh</button>
      <Feed aria-label="Recipe feed" {...props}>
        <FeedArticle>
          <h2>Soup</h2>
          <a href="/soup">Read soup</a>
        </FeedArticle>
        <FeedArticle>
          <h2>Salad</h2>
        </FeedArticle>
        <FeedArticle>
          <h2>Stew</h2>
        </FeedArticle>
      </Feed>
      <button type="button">Load older</button>
    </div>,
  );
  const feed = result.container.querySelector<HTMLElement>("[role='feed']")!;
  const articles = [...result.container.querySelectorAll<HTMLElement>("article")];
  const [before, after] = [
    ...result.container.querySelectorAll<HTMLButtonElement>(":scope > div > button"),
  ];
  return { ...result, feed, articles, before: before!, after: after! };
}

describe("feed composition", () => {
  it("preserves explicit set metadata through client registration", () => {
    const { container } = render(
      <Feed aria-label="Updates">
        <FeedArticle aria-posinset={4} aria-setsize={10}>
          Fourth
        </FeedArticle>
      </Feed>,
    );
    const article = container.querySelector("article")!;

    expect(article.getAttribute("aria-posinset")).toBe("4");
    expect(article.getAttribute("aria-setsize")).toBe("10");
  });

  it("renders role feed with focusable articles carrying posinset and setsize", () => {
    const { feed, articles } = renderFeed();
    expect(feed.getAttribute("aria-label")).toBe("Recipe feed");
    expect(feed.hasAttribute("aria-busy")).toBe(false);
    expect(articles).toHaveLength(3);
    expect(articles.map((article) => article.tabIndex)).toEqual([0, 0, 0]);
    expect(articles.map((article) => article.getAttribute("aria-posinset"))).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(articles.map((article) => article.getAttribute("aria-setsize"))).toEqual([
      "3",
      "3",
      "3",
    ]);
  });

  it("announces a known total through aria-setsize", () => {
    const { articles } = renderFeed({ total: 12 });
    expect(articles[0]!.getAttribute("aria-setsize")).toBe("12");
    expect(articles[2]!.getAttribute("aria-posinset")).toBe("3");
  });

  it("marks loading with aria-busy and data-busy", () => {
    const { feed } = renderFeed({ busy: true });
    expect(feed.getAttribute("aria-busy")).toBe("true");
    expect(feed.hasAttribute("data-busy")).toBe(true);
  });

  it("moves between articles with PageDown and PageUp, stopping at the ends", async () => {
    const { articles, user } = renderFeed();
    focus(articles[0]!);
    await user.keyboard("{PageDown}");
    expect(document.activeElement).toBe(articles[1]);

    await user.keyboard("{PageDown}");
    expect(document.activeElement).toBe(articles[2]);

    await user.keyboard("{PageDown}");
    expect(document.activeElement).toBe(articles[2]);

    await user.keyboard("{PageUp}");
    expect(document.activeElement).toBe(articles[1]);

    await user.keyboard("{PageUp}");
    expect(document.activeElement).toBe(articles[0]);

    await user.keyboard("{PageUp}");
    expect(document.activeElement).toBe(articles[0]);
  });

  it("moves from a control inside an article relative to that article", async () => {
    const { container, articles, user } = renderFeed();
    const link = container.querySelector<HTMLAnchorElement>("a")!;
    focus(link);
    await user.keyboard("{PageDown}");
    expect(document.activeElement).toBe(articles[1]);
  });

  it("escapes the feed with Ctrl+End and Ctrl+Home", async () => {
    const { articles, before, after, user } = renderFeed();
    focus(articles[1]!);
    await user.keyboard("{Control>}{End}{/Control}");
    expect(document.activeElement).toBe(after);

    focus(articles[1]!);
    await user.keyboard("{Control>}{Home}{/Control}");
    expect(document.activeElement).toBe(before);
  });

  it("leaves plain End and Home alone", async () => {
    const { articles, user } = renderFeed();
    focus(articles[1]!);
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(articles[1]);
  });
});

it("leaves existing articles alone for fixed totals and updates positions on keyed reorders", () => {
  const renders = new Set<string>();
  const articles = ["one", "two", "three"].map((id) => (
    <Profiler id={id} key={id} onRender={(key) => renders.add(key)}>
      <FeedArticle>{id}</FeedArticle>
    </Profiler>
  ));
  const { container, rerender } = setup(
    <Feed total={20} aria-label="News">
      {articles.slice(0, 2)}
    </Feed>,
  );
  renders.clear();
  rerender(
    <Feed total={20} aria-label="News">
      {articles}
    </Feed>,
  );
  expect(renders).toEqual(new Set(["three"]));
  rerender(
    <Feed total={20} aria-label="News">
      {[...articles].reverse()}
    </Feed>,
  );
  const items = [...container.querySelectorAll("article")];
  expect(items.map((item) => item.getAttribute("aria-posinset"))).toEqual(["1", "2", "3"]);
  rerender(<Feed aria-label="News">{articles.slice(1)}</Feed>);
  expect(items[0]!.getAttribute("aria-setsize")).toBe("2");
  expect(items[0]!.getAttribute("aria-posinset")).toBe("2");
});

it("updates the inferred total without rendering earlier native articles", () => {
  const renders = new Set<string>();
  const posts = ["a", "b", "c"].map((key) => (
    <Profiler id={key} key={key} onRender={(id) => renders.add(id)}>
      <FeedArticle>{key}</FeedArticle>
    </Profiler>
  ));
  const feed = (count: number, total?: number) => (
    <Feed aria-label="Posts" total={total}>
      {posts.slice(0, count)}
    </Feed>
  );
  const { container, rerender } = setup(feed(2));
  renders.clear();
  rerender(feed(3));
  expect(renders).toEqual(new Set(["c"]));
  const sizes = () =>
    [...container.querySelectorAll("article")].map((el) => el.getAttribute("aria-setsize"));
  expect(sizes()).toEqual(["3", "3", "3"]);
  rerender(feed(2, 50));
  expect(sizes()).toEqual(["50", "50"]);
  rerender(feed(1));
  expect(sizes()).toEqual(["1"]);
});

it("respects changing explicit metadata and returns to automatic numbering", () => {
  const view = (manual: boolean) => (
    <Feed aria-label="Posts">
      <FeedArticle
        as="section"
        aria-posinset={manual ? 4 : undefined}
        aria-setsize={manual ? 30 : undefined}
      >
        Post
      </FeedArticle>
    </Feed>
  );
  const { container, rerender } = setup(view(false));
  const article = container.querySelector("section")!;
  rerender(view(true));
  expect(article.getAttribute("aria-posinset")).toBe("4");
  expect(article.getAttribute("aria-setsize")).toBe("30");
  rerender(view(false));
  expect(article.getAttribute("aria-posinset")).toBe("1");
  expect(article.getAttribute("aria-setsize")).toBe("1");
});

it("delivers positions to custom parts and Fragment after a child-only insertion", async () => {
  function Post(props: ComponentProps<"article">) {
    return (
      <article {...props} data-number={props["aria-posinset"]} data-count={props["aria-setsize"]} />
    );
  }
  function Posts() {
    const [more, setMore] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setMore(!more)}>
          Toggle
        </button>
        {more && <FeedArticle>First</FeedArticle>}
        <FeedArticle as={Post}>Custom</FeedArticle>
        <FeedArticle as={Fragment}>
          <Post>Slotted</Post>
        </FeedArticle>
      </>
    );
  }
  const { container, user } = setup(
    <Feed aria-label="Posts">
      <Posts />
    </Feed>,
  );
  const counts = () =>
    [...container.querySelectorAll<HTMLElement>("[data-number]")].map((el) => [
      el.dataset.number,
      el.dataset.count,
    ]);
  expect(counts()).toEqual([
    ["1", "2"],
    ["2", "2"],
  ]);
  await user.click(container.querySelector("button")!);
  expect(counts()).toEqual([
    ["2", "3"],
    ["3", "3"],
  ]);
  await user.click(container.querySelector("button")!);
  expect(counts()).toEqual([
    ["1", "2"],
    ["2", "2"],
  ]);
});
