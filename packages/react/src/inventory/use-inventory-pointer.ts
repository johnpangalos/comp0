import { useRef, type PointerEvent, type RefObject } from "react";
import {
  hasSamePlacement,
  inventoryAnnouncement,
  inventoryCellAt,
  inventoryPointerDelta,
  inventoryTrackSteps,
  proposeInventoryChange,
  stepInventoryEntry,
  type InventoryInteraction,
  type InventoryLayout,
  type InventoryLayoutEntry,
} from "./inventory-layout.js";
import { type InventoryGestureOptions, type InventoryKeyboard } from "./use-inventory-keyboard.js";

type PointerTransaction = {
  pointerId: number;
  value: string;
  label: string;
  interaction: InventoryInteraction;
  startX: number;
  startY: number;
  columnStep: number;
  rowStep: number;
  /** The item's entry when the gesture began. */
  entry: InventoryLayoutEntry;
  /** The layout when the gesture began; cancelling restores it. */
  layout: InventoryLayout;
  latestEntry: InventoryLayoutEntry;
  previewInvalid: boolean;
  /** Whether the pointer travelled far enough to be a drag rather than a click. */
  dragged: boolean;
  /** Whether releasing without dragging starts a click-to-place gesture. */
  tapStarts: boolean;
  /** The last proposal that was resolved, with everything its outcome depends on. */
  proposed?: {
    column: number;
    row: number;
    columns: number;
    rows: number;
    canChange: InventoryGestureOptions["canChange"];
  };
};

/** Pixels a pointer may wander during a click. */
const CLICK_SLOP = 4;

function numberStyle(element: HTMLElement, property: string) {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(property));
  return Number.isFinite(value) ? value : 0;
}

function measureTrackSteps(root: HTMLElement, columns: number, rows: number) {
  return inventoryTrackSteps(
    {
      width:
        root.clientWidth - numberStyle(root, "padding-left") - numberStyle(root, "padding-right"),
      height:
        root.clientHeight - numberStyle(root, "padding-top") - numberStyle(root, "padding-bottom"),
      columnGap: numberStyle(root, "column-gap"),
      rowGap: numberStyle(root, "row-gap"),
    },
    columns,
    rows,
  );
}

/**
 * The pointer move/resize state machine: a handle captures the pointer, the
 * displacement is converted to whole grid steps against the measured tracks,
 * and release commits or cancels back to the layout the gesture began with.
 */
export function useInventoryPointer(
  options: InventoryGestureOptions & {
    rootRef: RefObject<HTMLElement | null>;
    keyboard: InventoryKeyboard;
  },
) {
  const { layout, setLayout, columns, rows, canChange, session, rootRef, keyboard } = options;
  const transaction = useRef<PointerTransaction | null>(null);

  const start = (
    event: PointerEvent<HTMLButtonElement>,
    value: string,
    label: string,
    kind: InventoryInteraction,
    tapStarts: boolean,
  ) => {
    const root = rootRef.current;
    const startingLayout = keyboard.pendingLayout() ?? layout;
    const entry = startingLayout.find((candidate) => candidate.value === value);
    if (!root || !entry) return;
    const steps = measureTrackSteps(root, columns, rows);
    if (!steps) return;
    event.preventDefault();
    if (keyboard.pendingLayout()) setLayout(startingLayout);
    keyboard.release();
    transaction.current = {
      pointerId: event.pointerId,
      value,
      label,
      interaction: kind,
      startX: event.clientX,
      startY: event.clientY,
      ...steps,
      entry,
      layout: startingLayout,
      latestEntry: entry,
      previewInvalid: false,
      dragged: false,
      tapStarts,
    };
    session.begin(value, kind, entry);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const current = transaction.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const travelled = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
    if (travelled > CLICK_SLOP) current.dragged = true;
    const delta = inventoryPointerDelta(
      { x: event.clientX - current.startX, y: event.clientY - current.startY },
      current,
    );
    // The transaction's layout is fixed, so the same snapped step against the same grid and veto
    // resolves to the same outcome that the last move already applied.
    const previous = current.proposed;
    if (
      previous?.column === delta.column &&
      previous.row === delta.row &&
      previous.columns === columns &&
      previous.rows === rows &&
      previous.canChange === canChange
    ) {
      return;
    }
    current.proposed = { column: delta.column, row: delta.row, columns, rows, canChange };
    const update = proposeInventoryChange({
      layout: current.layout,
      value: current.value,
      interaction: current.interaction,
      columns,
      rows,
      canChange,
      change: () => stepInventoryEntry(current.entry, current.interaction, delta.column, delta.row),
    });
    if (!update) return;
    current.previewInvalid = update.status === "invalid";
    session.preview(update.entry, current.previewInvalid);
    if (hasSamePlacement(current.latestEntry, update.entry)) return;
    if (update.status === "changed" && update.layout) {
      setLayout(update.layout);
      current.latestEntry = update.entry;
    }
    if (update.status === "unchanged") {
      setLayout(current.layout);
      current.latestEntry = update.entry;
    }
  };

  const clear = (event: PointerEvent<HTMLButtonElement>) => {
    transaction.current = null;
    session.end();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  /** A click without a drag: the handle stays active until a cell is clicked. */
  const startPlacing = (handle: HTMLButtonElement, current: PointerTransaction) => {
    // Escape and leaving the handle cancel, and pointerdown was prevented from focusing it.
    handle.focus({ preventScroll: true });
    keyboard.begin(current.value, current.label, current.interaction);
    session.announce(inventoryAnnouncement("tap", current.interaction, current.label));
  };

  /** The grid cell under a viewport point, while a gesture is waiting for one. */
  const cellAt = (clientX: number, clientY: number) => {
    const root = rootRef.current;
    if (!root || !keyboard.pendingLayout()) return undefined;
    const steps = measureTrackSteps(root, columns, rows);
    if (!steps) return undefined;
    const box = root.getBoundingClientRect();
    const x = clientX - box.left - root.clientLeft - numberStyle(root, "padding-left");
    const y = clientY - box.top - root.clientTop - numberStyle(root, "padding-top");
    const offset = { x: x + root.scrollLeft, y: y + root.scrollTop };
    return inventoryCellAt(offset, steps, columns, rows);
  };

  const finish = (event: PointerEvent<HTMLButtonElement>) => {
    const current = transaction.current;
    if (!current || current.pointerId !== event.pointerId) return;
    clear(event);
    if (!current.dragged) {
      if (current.tapStarts) startPlacing(event.currentTarget, current);
      return;
    }
    if (current.previewInvalid) {
      session.announce(inventoryAnnouncement("invalid", current.interaction, current.label));
    } else {
      session.announce(
        inventoryAnnouncement("result", current.interaction, current.label, current.latestEntry),
      );
    }
  };

  const cancel = (event: PointerEvent<HTMLButtonElement>) => {
    const current = transaction.current;
    if (!current || current.pointerId !== event.pointerId) return;
    setLayout(current.layout);
    clear(event);
    session.announce(inventoryAnnouncement("cancel", current.interaction, current.label));
  };

  return { start, move, finish, cancel, cellAt };
}
