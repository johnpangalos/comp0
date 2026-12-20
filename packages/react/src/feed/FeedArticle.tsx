import { useId, type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreSelector } from "../internal/value-store.js";
import { useFeedContext } from "./feed-shared.js";

export type FeedArticleProps = ComponentProps<"article"> & AsProp;

/**
 * One article in the feed: a native article element that can receive focus
 * (tabIndex -1) so PageDown and PageUp can walk the list. Articles register
 * in document order and announce their aria-posinset and aria-setsize
 * automatically. Give each article an aria-labelledby pointing at its title
 * so screen readers hear what it is about.
 */
export function FeedArticle({ as, ref, ...props }: FeedArticleProps) {
  const { collection, positions, size } = useFeedContext("FeedArticle");
  const key = useId();

  const register = (element: HTMLElement | null) => {
    if (!element) return;
    collection.register({ key, textValue: "", element });
    return () => {
      collection.unregister(key, element);
    };
  };
  const articleRef = useComposedRefs(register, ref);

  const position = useStoreSelector(positions, (p) => p.get(key));

  const Part = partElement(as, "article");
  return (
    <Part
      {...props}
      ref={articleRef}
      // In the tab sequence per the APG feed pattern, so keyboard users can
      // reach articles and the feed's PageUp/PageDown navigation.
      tabIndex={props.tabIndex ?? 0}
      aria-posinset={props["aria-posinset"] ?? position}
      aria-setsize={props["aria-setsize"] ?? (position === undefined ? undefined : size)}
    />
  );
}
