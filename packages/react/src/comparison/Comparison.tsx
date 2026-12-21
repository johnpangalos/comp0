import { useCollectionBatch } from "../internal/collection-batch.js";
import { useLayoutEffect, useState, type ComponentProps } from "react";
import { useCollection, useComposedRefs } from "@comp0/core";
import { useBusy } from "../internal/busy.js";
import { warnOnce } from "../internal/dev.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useValueStore } from "../internal/value-store.js";
import { ComparisonContext, type ComparisonOptionItem } from "./comparison-shared.js";

const EMPTY_OPTIONS: ReadonlyMap<string, boolean> = new Map();

export type ComparisonProps = ComponentProps<"table"> & AsProp;

/**
 * A native table that sets options side by side: each option is a column
 * header, each feature a row header, so assistive technology announces both
 * for every value. Name it with a native caption child, `aria-label`, or
 * `aria-labelledby`.
 */
export function Comparison({ as, ref, ...props }: ComparisonProps) {
  const busy = useBusy();
  const schedule = useCollectionBatch();
  const collection = useCollection<ComparisonOptionItem>();
  const options = useValueStore<ReadonlyMap<string, boolean>>(EMPTY_OPTIONS);
  const [element, setElement] = useState<HTMLTableElement | null>(null);
  const [rowWatchers] = useState(() => new Map<Element, () => void>());

  // Options register in their own layout effects, which run before this one, so the order is
  // read once here and then kept current by the collection's change notifications.
  useLayoutEffect(() => {
    const syncOptions = () => {
      const items = collection.items();
      const next = new Map<string, boolean>();
      for (const item of items) next.set(item.key, item.recommended);
      options.set(next);
    };
    syncOptions();
    return collection.subscribe(() => schedule(syncOptions));
  }, [collection, options, schedule]);

  // Share one MutationObserver for the entire table instead of one per ComparisonRow.
  useLayoutEffect(() => {
    const table = element;
    if (!table) return;
    const observer = new MutationObserver((records) => {
      const dirty = new Set<Element>();
      for (const { target } of records) {
        let row: Element | null = target.parentElement;
        if (target instanceof Element) row = target;
        while (row && row !== table) {
          if (rowWatchers.has(row)) dirty.add(row);
          row = row.parentElement;
        }
      }
      for (const row of dirty) rowWatchers.get(row)?.();
    });
    observer.observe(table, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [element, rowWatchers]);

  useLayoutEffect(() => {
    if (!element || busy) return;
    const named =
      element.hasAttribute("aria-label") ||
      element.hasAttribute("aria-labelledby") ||
      element.querySelector(":scope > caption");
    if (!named) {
      warnOnce(
        "comparison-name",
        "Comparison needs an accessible name: add a caption child, aria-label, or aria-labelledby.",
      );
    }
  }, [busy, element]);

  const watchRow = (row: HTMLElement, sync: () => void) => {
    rowWatchers.set(row, sync);
    return () => {
      if (rowWatchers.get(row) === sync) rowWatchers.delete(row);
    };
  };

  const tableRef = useComposedRefs(ref, setElement);
  const Part = partElement(as, "table");
  return (
    <ComparisonContext value={{ options, collection, watchRow }}>
      <Part data-comp0="comparison" {...props} ref={tableRef} />
    </ComparisonContext>
  );
}
