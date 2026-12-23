import { useState, type ComponentProps, type FocusEvent, type KeyboardEvent } from "react";
import { getRovingFocusTarget, useCollection, useCollectionNavigation } from "@comp0/core";
import { useCollectionPass, useCollectionSeed } from "../internal/collection-pass.js";
import { useCollectionFocusRecovery } from "../internal/collection-focus-recovery.js";
import { useOrderedCollection } from "../internal/ordered-collection.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useSelectionState } from "../internal/selection.js";
import { useItemSelection, useTabStopStore } from "../internal/tab-stop.js";
import {
  createTreeShape,
  TreeContext,
  TreeGroupScopeContext,
  TreeSetContext,
  type TreeCollectionItem,
  type TreeContextValue,
} from "./tree-shared.js";
import { writingDirection } from "../internal/writing-direction.js";

export type TreeProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> &
  AsProp & {
    /** Controlled or initial selected item; selection is single. */
    value?: string | undefined;
    defaultValue?: string | undefined;
    /** Receives the selected item's value. */
    onChange?: ((value: string) => void) | undefined;
    /** Controlled or initial values of the open (expanded) items. */
    open?: string[] | undefined;
    defaultOpen?: string[] | undefined;
    /** Receives the next list of open item values. */
    onOpenChange?: ((open: string[]) => void) | undefined;
  };

export function Tree({
  as,
  value,
  defaultValue,
  onChange,
  open: openProp,
  defaultOpen,
  onOpenChange,
  onFocus,
  onBlur,
  onKeyDown,
  children,
  ...props
}: TreeProps) {
  const [selection, setSelected] = useItemSelection({
    value,
    defaultValue: defaultValue ?? "",
    onChange,
  });
  const { selection: open, change: setOpen } = useSelectionState<string[]>({
    value: openProp,
    defaultValue: defaultOpen ?? [],
    onChange: onOpenChange,
  });
  const navigate = useCollectionNavigation();
  const collection = useCollection<TreeCollectionItem>();
  const rootScope = useOrderedCollection();
  // The item that last held focus or was chosen, recorded under the selection current at the
  // time, else the selected item, else the first enabled item. Items inside a collapsed group
  // register as disabled, so the stop never sits in one: collapsing the group that holds the
  // recorded or selected item hands the stop to that item's nearest visible ancestor. The stop lives outside React state, so a focus
  // move re-renders only the two items whose tabIndex changes (bench:
  // collection-tab-stop.bench.tsx, PERFORMANCE.md).
  // On the server and while hydrating, the items are collected before they render, so the stop
  // is already resolved in server HTML.
  const seed = useCollectionSeed();
  // The same pass records each item's place among its siblings and which items own a group, so
  // aria-posinset, aria-setsize, and aria-expanded are in server HTML too.
  const [shape] = useState(createTreeShape);
  const pass = useCollectionPass(seed, children);
  // Registered items know their parent; before they register (on the server and while
  // hydrating) the pass recorded it.
  const parentOf = (key: string) => {
    const item = collection.get(key);
    return item ? item.parent : shape.parent(key);
  };
  const tabStops = useTabStopStore(collection, seed, parentOf);
  const setFocusedKey = (key: string) => {
    tabStops.focus(key, selection.get());
  };

  // Arrow keys, Home/End, and typeahead walk VISIBLE rows only: a collapsed
  // TreeGroup renders with the hidden attribute, so checking an item's
  // ancestors for [hidden] excludes collapsed subtrees lazily on demand.
  const isItemVisible = (item: TreeCollectionItem) =>
    item.element !== null && item.element.closest("[hidden]") === null;

  // Nested items contain their descendants, so the innermost registered element around the
  // target is the item it belongs to. Prefer O(1) closest + registry lookup over an O(n) scan.
  const itemAround = (target: Node | null) => {
    if (!target) return undefined;
    const element = target.nodeType === 1 ? (target as Element) : target.parentElement;
    const row = element?.closest('[role="treeitem"]');
    if (row) {
      const key = row.getAttribute("data-value");
      if (key !== null) {
        const found = collection.get(key);
        if (found?.element === row) return found;
      }
    }
    return collection
      .items()
      .filter((item) => item.element?.contains(target))
      .at(-1);
  };

  const setItemOpen = (key: string, nextOpen: boolean) => {
    setOpen((current) => {
      const has = current.includes(key);
      if (nextOpen && !has) return [...current, key];
      if (!nextOpen && has) return current.filter((entry) => entry !== key);
      return current;
    });
  };

  const toggleOpen = (key: string) => {
    setOpen((current) => {
      if (current.includes(key)) return current.filter((entry) => entry !== key);
      return [...current, key];
    });
  };

  const focusItem = (key: string) => {
    const element = collection.get(key)?.element;
    if (!element) return;
    setFocusedKey(key);
    element.focus();
  };
  const recovery = useCollectionFocusRecovery(collection, focusItem);

  const context: TreeContextValue = {
    seed,
    shape,
    tabStops,
    selection,
    open,
    setFocusedKey,
    setSelectedKey: setSelected,
    toggleOpen,
    collection,
  };

  const Part = partElement(as, "div");
  return (
    <TreeContext value={context}>
      <TreeSetContext value={null}>
        <TreeGroupScopeContext value={rootScope}>
          {pass}
          <Part
            data-comp0="tree"
            {...props}
            role="tree"
            onFocus={(event: FocusEvent<HTMLDivElement>) => {
              onFocus?.(event);
              recovery.onFocus(event);
              if (event.defaultPrevented) return;
              const item = itemAround(event.target);
              if (item && !item.disabled) setFocusedKey(item.key);
            }}
            onBlur={(event: FocusEvent<HTMLDivElement>) => {
              onBlur?.(event);
              recovery.onBlur(event);
            }}
            onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
              onKeyDown?.(event);
              if (event.defaultPrevented) return;
              const ownerWindow = event.currentTarget.ownerDocument.defaultView;
              const target =
                ownerWindow && event.target instanceof ownerWindow.HTMLElement
                  ? event.target
                  : null;
              const current = itemAround(target);
              const currentElement = current?.element;
              if (!current || !currentElement || !isItemVisible(current)) return;
              const rtl = writingDirection(event.currentTarget) === "rtl";
              const expandKey = rtl ? "ArrowLeft" : "ArrowRight";
              const collapseKey = rtl ? "ArrowRight" : "ArrowLeft";

              if (event.key === expandKey) {
                // A descendant group can only belong to this item: groups only
                // ever render inside their own parent item.
                if (current.disabled || currentElement.querySelector('[role="group"]') === null) {
                  return;
                }
                event.preventDefault();
                if (!open.get().has(current.key)) {
                  setItemOpen(current.key, true);
                  return;
                }
                // The first child of an expanded item is the next visible row
                // inside its element.
                const items = collection.items();
                const startIndex = items.indexOf(current);
                if (startIndex >= 0) {
                  for (let i = startIndex + 1; i < items.length; i += 1) {
                    const candidate = items[i]!;
                    if (!candidate.element || !currentElement.contains(candidate.element)) break;
                    if (isItemVisible(candidate)) {
                      focusItem(candidate.key);
                      break;
                    }
                  }
                }
                return;
              }
              if (event.key === collapseKey) {
                const expandable = currentElement.querySelector('[role="group"]') !== null;
                if (expandable && open.get().has(current.key) && !current.disabled) {
                  event.preventDefault();
                  setItemOpen(current.key, false);
                  return;
                }
                let parent: TreeCollectionItem | undefined;
                for (let key = current.parent; key; key = parent.parent) {
                  const candidate = collection.get(key);
                  if (!candidate) break;
                  if (isItemVisible(candidate)) {
                    parent = candidate;
                    break;
                  }
                  parent = candidate;
                }
                if (parent && !isItemVisible(parent)) parent = undefined;
                if (!parent && current.parent === null) {
                  parent = collection
                    .items()
                    .filter(
                      (item) =>
                        item !== current &&
                        isItemVisible(item) &&
                        item.element?.contains(currentElement),
                    )
                    .at(-1);
                }
                if (parent && !parent.disabled) {
                  event.preventDefault();
                  focusItem(parent.key);
                }
                return;
              }
              // Enter and Space select in TreeItem's own handler; anything they
              // handled arrives here already default-prevented.
              if (event.key === "Enter" || event.key === " ") return;
              const items = collection.items();
              let key = getRovingFocusTarget(items, current.key, event.key, {
                orientation: "vertical",
                isVisible: isItemVisible,
              });
              if (!key && event.key.length === 1) {
                const visible = items.filter(isItemVisible);
                key = navigate(event.key, visible, current.key, { orientation: "vertical" });
              }
              if (!key) return;
              event.preventDefault();
              focusItem(key);
            }}
          >
            {children}
          </Part>
        </TreeGroupScopeContext>
      </TreeSetContext>
    </TreeContext>
  );
}
