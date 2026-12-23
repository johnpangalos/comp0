import { useEffectEvent, useLayoutEffect, useRef, type FocusEvent } from "react";
import { type Collection, type CollectionItem } from "@comp0/core";
import { mayMoveFocus, useBusy } from "./busy.js";

type Snapshot<T extends CollectionItem> = {
  items: readonly T[];
  keys: string[];
  indexByElement: Map<Element, number>;
};

type FocusRecord = {
  key: string;
  target: HTMLElement;
  keys: readonly string[];
  index: number;
  ancestors: string[];
};

/** Recover DOM focus, not just the roving Tab stop, after an item ceases to be reachable. */
export function useCollectionFocusRecovery<T extends CollectionItem>(
  collection: Collection<T>,
  focusItem: (key: string) => void,
  /** Takes focus when no item is left to receive it. */
  focusEmpty?: () => void,
) {
  const record = useRef<FocusRecord | null>(null);
  const snapshotRef = useRef<Snapshot<T> | null>(null);
  const busy = useBusy();
  const reachable = (item: T | undefined) =>
    Boolean(item?.element?.isConnected && !item.disabled && !item.element.closest("[hidden]"));

  const getSnapshot = () => {
    const items = collection.items();
    const cached = snapshotRef.current;
    if (cached && cached.items === items) return cached;
    const indexByElement = new Map<Element, number>();
    for (let i = 0; i < items.length; i += 1) {
      const element = items[i]?.element;
      if (element) indexByElement.set(element, i);
    }
    const next: Snapshot<T> = { items, keys: items.map((item) => item.key), indexByElement };
    snapshotRef.current = next;
    return next;
  };

  const recover = useEffectEvent(() => {
    const last = record.current;
    if (!last || !mayMoveFocus(busy)) return;
    const current = collection.get(last.key);
    if (reachable(current) && last.target.isConnected) return;
    const document = last.target.ownerDocument;
    if (document.activeElement !== last.target && document.activeElement !== document.body) return;
    record.current = null;

    if (reachable(collection.get(last.key))) {
      focusItem(last.key);
      return;
    }
    for (let i = 0; i < last.ancestors.length; i += 1) {
      const candidate = last.ancestors[i]!;
      if (reachable(collection.get(candidate))) {
        focusItem(candidate);
        return;
      }
    }
    const { keys, index } = last;
    for (let i = index + 1; i < keys.length; i += 1) {
      const key = keys[i]!;
      if (reachable(collection.get(key))) {
        focusItem(key);
        return;
      }
    }
    for (let i = index - 1; i >= 0; i -= 1) {
      const key = keys[i]!;
      if (reachable(collection.get(key))) {
        focusItem(key);
        return;
      }
    }
    const first = collection.items().find(reachable);
    if (first) focusItem(first.key);
    else focusEmpty?.();
  });

  useLayoutEffect(() => {
    let active = true;
    let queued = false;
    const unsubscribe = collection.subscribe(() => {
      snapshotRef.current = null;
      if (!record.current || queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (active) recover();
      });
    });
    return () => {
      active = false;
      snapshotRef.current = null;
      unsubscribe();
    };
  }, [collection]);

  return {
    onFocus(event: FocusEvent<HTMLElement>) {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const { keys, indexByElement } = getSnapshot();
      // Walk up from target to find the innermost registered item and any enclosing
      // ancestor items (for nested trees) in O(depth) instead of scanning all items.
      let index = -1;
      const ancestors: string[] = [];
      const root = event.currentTarget;
      for (let node: Element | null = target; node; node = node.parentElement) {
        const found = indexByElement.get(node);
        if (found !== undefined) {
          if (index === -1) index = found;
          else ancestors.push(keys[found]!);
        }
        if (node === root) break;
      }
      if (index === -1) return;
      // Preserve a reference to the shared order snapshot without copying or mapping
      // every item on every focus event; recovery scans it only if the focused item disappears.
      record.current = {
        key: keys[index]!,
        target,
        keys,
        index,
        ancestors,
      };
    },
    onBlur(event: FocusEvent<HTMLElement>) {
      const next = event.relatedTarget;
      if (next && event.currentTarget.contains(next)) return;
      if (next && next !== event.currentTarget.ownerDocument.body) {
        record.current = null;
        return;
      }
      const last = record.current;
      // A blur to nowhere while a still-reachable item remains is intentional;
      // a disappearing or newly disabled item is handled by the registry update.
      queueMicrotask(() => {
        if (
          last &&
          record.current === last &&
          reachable(collection.get(last.key)) &&
          last.target.isConnected &&
          last.target.ownerDocument.activeElement !== last.target
        ) {
          record.current = null;
        }
      });
    },
  };
}
