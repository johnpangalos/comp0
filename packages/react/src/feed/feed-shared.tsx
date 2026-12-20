import { type Collection, type CollectionItem } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";
import { FOCUSABLE_SELECTOR } from "../internal/focusable.js";

export type Article = CollectionItem & {
  place: (position: number, size: number) => void;
};

export const [FeedContext, useFeedContext] = createRequiredContext<Collection<Article>>("Feed");

// Start at the feed boundary so jumping over a long feed never visits its articles.
function outside(feed: HTMLElement, forward: boolean) {
  const root = feed.getRootNode();
  if (root === feed) return null;
  const walker = feed.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  walker.currentNode = feed;
  let node: Node | null;
  if (forward) {
    while (!walker.nextSibling()) {
      if (!walker.parentNode()) return null;
    }
    node = walker.currentNode;
  } else node = walker.previousNode();
  while (node) {
    const element = node as HTMLElement;
    if (
      element.tabIndex >= 0 &&
      element.matches(FOCUSABLE_SELECTOR) &&
      !element.matches(":disabled") &&
      !element.closest("[hidden]")
    )
      return element;
    if (forward) node = walker.nextNode();
    else node = walker.previousNode();
  }
  return null;
}

export function firstFocusableAfter(feed: HTMLElement) {
  return outside(feed, true);
}

export function firstFocusableBefore(feed: HTMLElement) {
  return outside(feed, false);
}
