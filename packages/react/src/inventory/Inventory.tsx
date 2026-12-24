import { createValueStore, useStoreSelector } from "../internal/value-store.js";
import {
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { dataAttr, useComposedRefs, useControllableState } from "@comp0/core";
import { useWarnOnce } from "../internal/dev.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { inventoryItemFocusables, InventoryContext } from "./inventory-shared.js";
import { sanitizeInventoryLayout, type InventoryLayout } from "./inventory-layout.js";
import {
  findInventoryNeighbor,
  inventoryTabTarget,
  isInventoryDirection,
} from "./inventory-navigation.js";
import { useInventoryKeyboard } from "./use-inventory-keyboard.js";
import { useInventoryPointer } from "./use-inventory-pointer.js";
import { useInventorySession } from "./use-inventory-session.js";
import { visuallyHiddenStyle } from "../visually-hidden/visually-hidden-shared.js";

const CONTROL_SELECTOR = [
  "a[href], button, input, label, select, summary, textarea",
  // The handles render another element with `as`.
  "[data-comp0='inventory-move-handle'], [data-comp0='inventory-resize-handle']",
].join();

export type InventoryProps = Omit<ComponentProps<"ol">, "defaultValue" | "onChange"> &
  AsProp & {
    columns: number;
    rows: number;
    value?: InventoryLayout | undefined;
    defaultValue?: InventoryLayout | undefined;
    /** Receives the complete next layout in grid units rather than a DOM ChangeEvent. */
    onChange?: ((value: InventoryLayout) => void) | undefined;
    /** Vetoes a complete proposed layout for the item being moved or resized. */
    canChange?: ((value: InventoryLayout, changedValue: string) => boolean) | undefined;
  };

export function Inventory({
  as,
  columns: columnsProp,
  rows: rowsProp,
  value,
  defaultValue,
  onChange,
  canChange,
  children,
  onKeyDown,
  onClick,
  onPointerDownCapture,
  style,
  ref,
  ...props
}: InventoryProps) {
  const warn = useWarnOnce();
  const [rawLayout, setLayout] = useControllableState<InventoryLayout>({
    value,
    defaultValue: defaultValue ?? [],
    onChange,
  });
  const { layout, columns, rows, problems } = sanitizeInventoryLayout(
    rawLayout,
    columnsProp,
    rowsProp,
  );
  for (const problem of problems) warn(problem.key, problem.message);
  const rootRef = useRef<HTMLOListElement | null>(null);
  const composedRef = useComposedRefs(rootRef, ref);
  const entries = new Map(layout.map((entry) => [entry.value, entry]));
  const [focus, resetFocus] = useState(() => createValueStore(layout[0]?.value ?? ""));
  const validFocus = useStoreSelector(focus, (key) => entries.has(key) || (!key && !entries.size));
  const session = useInventorySession();
  const gesture = { layout, setLayout, columns, rows, canChange, session };
  const keyboard = useInventoryKeyboard(gesture);
  const pointer = useInventoryPointer({ ...gesture, rootRef, keyboard });

  // Reset during render, not after commit, so no commit renders without a tab stop. Resetting the
  // state (rather than deriving a fallback) keeps the stop put if the removed item comes back.
  if (!validFocus) resetFocus(() => createValueStore(layout[0]?.value ?? ""));

  const context = {
    activeValue: session.activeValue,
    columns,
    focus,
    interaction: session.interaction,
    entries,
    previewEntry: session.previewEntry,
    previewInvalid: session.previewInvalid,
    rows,

    keyboard,
    pointer,
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target) return;
    const key = event.key;
    if (key !== "Tab" && !isInventoryDirection(key)) return;
    let item: HTMLElement | null = target;
    while (item && item.parentElement !== event.currentTarget) item = item.parentElement;
    if (!(item instanceof HTMLLIElement) || item.dataset["value"] === undefined) return;

    if (key === "Tab") {
      const focusables = inventoryItemFocusables(item);
      if (event.shiftKey && target === item) return;
      const destination = inventoryTabTarget(focusables, target, event.shiftKey);
      if (!destination) return;
      event.preventDefault();
      if (destination === "card") item.focus();
      else destination.focus();
      return;
    }

    if (target !== item || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const nextValue = findInventoryNeighbor(layout, item.dataset["value"], key);
    if (!nextValue) return;
    for (const next of event.currentTarget.children) {
      if (!(next instanceof HTMLLIElement) || next.dataset["value"] !== nextValue) continue;
      event.preventDefault();
      focus.set(nextValue);
      next.focus();
      return;
    }
  };

  /** The cell a press on the grid picks for a waiting move or resize. Controls keep their click. */
  const pickedCell = (event: MouseEvent<HTMLOListElement>) => {
    if (event.target instanceof Element && event.target.closest(CONTROL_SELECTOR)) return undefined;
    return pointer.cellAt(event.clientX, event.clientY);
  };

  const handlePointerDown = (event: PointerEvent<HTMLOListElement>) => {
    onPointerDownCapture?.(event);
    // Keeps focus on the active handle, whose blur would cancel the gesture.
    if (!event.defaultPrevented && pickedCell(event)) event.preventDefault();
  };

  const handleClick = (event: MouseEvent<HTMLOListElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.detail === 0) return;
    const cell = pickedCell(event);
    if (cell) keyboard.place(cell.column, cell.row);
  };

  const Part = partElement(as, "ol");
  return (
    <InventoryContext value={context}>
      <Part
        data-comp0="inventory"
        {...props}
        ref={composedRef}
        data-dragging={dataAttr(session.interaction === "move")}
        data-resizing={dataAttr(session.interaction === "resize")}
        onKeyDown={handleKeyDown}
        onClick={handleClick}
        onPointerDownCapture={handlePointerDown}
        style={{
          ...style,
          display: "grid",
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {children}
      </Part>
      <output style={visuallyHiddenStyle} aria-live="polite" aria-atomic="true">
        {session.announcement}
      </output>
    </InventoryContext>
  );
}

export type { InventoryLayout, InventoryLayoutEntry } from "./inventory-layout.js";
