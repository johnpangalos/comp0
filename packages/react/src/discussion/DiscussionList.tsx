import { useRef, type ComponentProps } from "react";
import { composeRefs, useCollection } from "@comp0/core";
import { useCollectionFocusRecovery } from "../internal/collection-focus-recovery.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { DiscussionListContext } from "./discussion-shared.js";

export type DiscussionListProps = ComponentProps<"div"> & AsProp;

/**
 * Several discussions together. When the focused one leaves, because it was resolved
 * or deleted, focus moves to the next discussion, or to the list once it is empty.
 * Name it with `aria-label` or `aria-labelledby`.
 */
export function DiscussionList({ as, ref, ...props }: DiscussionListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const collection = useCollection();
  const recovery = useCollectionFocusRecovery(
    collection,
    (key) => collection.get(key)?.element?.focus(),
    () => listRef.current?.focus(),
  );

  const Part = partElement(as, "div");
  return (
    <DiscussionListContext value={{ collection, recovery }}>
      <Part
        data-comp0="discussion-list"
        tabIndex={-1}
        {...props}
        ref={composeRefs(ref, listRef)}
        role={props.role ?? "group"}
      />
    </DiscussionListContext>
  );
}
