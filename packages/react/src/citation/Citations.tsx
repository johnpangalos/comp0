import { useCollectionBatch } from "../internal/collection-batch.js";
import { useId, useLayoutEffect, useState, type ReactNode } from "react";
import { useCollection } from "@comp0/core";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { createValueStore } from "../internal/value-store.js";
import { CitationsContext, type CitationEntry } from "./citation-shared.js";

export type CitationsProps = RootProps<{
  children?: ReactNode | undefined;
}>;

/**
 * Connects inline Citation parts to the Sources list, wherever each sits in
 * the answer. Citations are numbered by their source's position in the list.
 */
export function Citations({ as, children, ...props }: CitationsProps) {
  const baseId = useId();
  const schedule = useCollectionBatch();
  const collection = useCollection();
  const [sources] = useState(() => createValueStore<ReadonlyMap<string, CitationEntry>>(new Map()));

  // Sources register in their own layout effects, which run before this one, so the order is
  // read once here and then kept current by the collection's change notifications.
  useLayoutEffect(() => {
    const syncSources = () => {
      const items = collection.items();
      const previous = sources.get();
      let changed = items.length !== previous.size;
      const next = new Map<string, CitationEntry>();
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index]!;
        const existing = previous.get(item.key);
        if (existing && existing.position === index && existing.title === item.textValue) {
          next.set(item.key, existing);
        } else {
          changed = true;
          next.set(item.key, { title: item.textValue, position: index });
        }
      }
      if (changed) sources.set(next);
    };
    syncSources();
    return collection.subscribe(() => schedule(syncSources));
  }, [collection, schedule, sources]);

  const Root = rootElement(as);
  return (
    <CitationsContext value={{ baseId, sources, collection }}>
      <Root data-comp0="citations" {...props}>
        {children}
      </Root>
    </CitationsContext>
  );
}
