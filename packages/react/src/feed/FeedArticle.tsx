import { useId, useState, type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useFeedContext } from "./feed-shared.js";

export type FeedArticleProps = ComponentProps<"article"> & AsProp;

/**
 * One article in the feed: a native article element that can receive focus
 * (tabIndex 0) so PageDown and PageUp can walk the list. Articles register
 * in document order and announce their aria-posinset and aria-setsize
 * automatically. Give each article an aria-labelledby pointing at its title
 * so screen readers hear what it is about.
 */
export function FeedArticle({ as, ref, ...props }: FeedArticleProps) {
  const collection = useFeedContext("FeedArticle");
  const key = useId();
  const native = as === undefined || typeof as === "string";
  const [placement, setPlacement] = useState<{ position: number; size: number }>();
  const position = props["aria-posinset"];
  const size = props["aria-setsize"];
  const register = (element: HTMLElement | null) => {
    if (!element) return;
    let lastPosition: number | undefined;
    let lastSize: number | undefined;
    collection.register({
      key,
      textValue: "",
      element,
      place(nextPosition, nextSize) {
        if (nextPosition === lastPosition && nextSize === lastSize) return;
        // A changing total touches every article (list-and-feed.bench.tsx,
        // PERFORMANCE.md). Keep computed metadata on native nodes. Custom
        // parts and Fragment still receive the values as React props.
        if (!native) {
          setPlacement((previous) => {
            if (previous?.position === nextPosition && previous.size === nextSize) return previous;
            return { position: nextPosition, size: nextSize };
          });
        } else {
          if (position === undefined && lastPosition !== nextPosition) {
            element.setAttribute("aria-posinset", String(nextPosition));
          }
          if (size === undefined && lastSize !== nextSize) {
            element.setAttribute("aria-setsize", String(nextSize));
          }
        }
        lastPosition = nextPosition;
        lastSize = nextSize;
      },
    });
    return () => {
      collection.unregister(key, element);
    };
  };
  const articleRef = useComposedRefs(register, ref);

  const Part = partElement(as, "article");
  return (
    <Part
      data-comp0="feed-article"
      {...props}
      ref={articleRef}
      // In the tab sequence per the APG feed pattern, so keyboard users can
      // reach articles and the feed's PageUp/PageDown navigation.
      tabIndex={props.tabIndex ?? 0}
      aria-posinset={position ?? (native ? undefined : placement?.position)}
      aria-setsize={size ?? (native ? undefined : placement?.size)}
    />
  );
}
