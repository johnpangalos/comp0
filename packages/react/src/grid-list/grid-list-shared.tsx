import { type useGridListDrag } from "./grid-list-drag.js";
import { cloneElement, Fragment, isValidElement, type ElementType, type ReactNode } from "react";
import { type CollectionItem } from "@comp0/core";
import { type CollectionSeed } from "../internal/collection-pass.js";
import { createRequiredContext } from "../internal/context.js";
import { type Selection } from "../internal/selection.js";
import { type ItemSelection, type TabStopStore } from "../internal/tab-stop.js";

export type GridListContextValue = {
  /** What the collection pass and the rows fill on the server and while hydrating. */
  seed: CollectionSeed;
  /** The one row rendered with tabIndex 0; rows read it with `useIsTabStop`. */
  tabStops: TabStopStore;
  /** The numbered selection the stop is resolved under. */
  selection: ItemSelection;
  /** The selected values with `type="multiple"`; null when one value is selected. */
  selectedValues: Selection | null;
  /** Records the row that holds focus or was activated, so the stop stays on it. */
  setFocusedKey: (key: string) => void;
  setSelectedKey: (key: string) => void;
  /** Registers or updates one row; registering an unchanged row is a no-op. */
  register: (item: CollectionItem) => void;
  /** Removes a row, but only while `element` is still the registered one. */
  unregister: (key: string, element: HTMLElement) => void;
};

export const [GridListContext, useGridListContext] =
  createRequiredContext<GridListContextValue>("GridList");

export type GridListDropTarget = {
  value: string;
  edge: "before" | "after";
};

export type GridListOrder = Readonly<Record<string, readonly string[]>>;

export type GridListMove = {
  value: string;
  from: { list: string; index: number };
  to: { list: string; index: number };
  before: string | null;
};

export type GridListGroupSource = {
  list: string;
  value: string;
  label: string;
  /** Set when a click on the drag handle started the move. */
  placing?: boolean | undefined;
};

export type GridListGroupDropTarget = {
  list: string;
  value: string | null;
  edge: "before" | "after";
};

export type GridListFocusRequest = {
  list: string;
  value: string;
};

export type GridListReorderGroupContextValue = {
  source: GridListGroupSource | null;
  target: GridListGroupDropTarget | null;
  focusRequest: GridListFocusRequest | null;
  hasList: (name: string) => boolean;
  acknowledgeFocusRequest: (request: GridListFocusRequest) => void;
  registerList: (name: string, element: HTMLElement) => void;
  unregisterList: (name: string, element: HTMLElement) => void;
  registerRow: (
    list: string,
    value: string,
    label: string,
    element: HTMLElement,
    disabled: boolean,
  ) => void;
  unregisterRow: (list: string, value: string, element: HTMLElement) => void;
  startDrag: (list: string, value: string, label: string) => void;
  setDropTarget: (target: GridListGroupDropTarget | null) => void;
  commitDrop: () => void;
  endDrag: () => void;
  /** Starts a keyboard move session: arrows retarget, Enter drops, Escape cancels. */
  beginKeyboardMove: (list: string, value: string) => void;
  retargetKeyboardMove: (direction: "up" | "down" | "left" | "right") => void;
  commitKeyboardMove: () => void;
  cancelKeyboardMove: () => void;
  /** Starts a move by clicks: the next click on a row or list chooses where it goes. */
  startPlacing: (list: string, value: string) => void;
  place: (list: string, value: string | null) => void;
  moveWithin: (list: string, value: string, delta: -1 | 1) => void;
};

type MoveControls = {
  movePending: boolean;
  hasList: (name: string) => boolean;
  moveTo: (list: string, value: string, targetList: string) => void;
  canMoveTo: (list: string, value: string, targetList: string) => boolean;
  getListLabel: (name: string) => string;
};

export const [GridListMoveContext, , useOptionalGridListMoveContext] =
  createRequiredContext<MoveControls>("GridListReorderGroup");

export const [GridListReorderGroupContext, , useOptionalGridListReorderGroupContext] =
  createRequiredContext<GridListReorderGroupContextValue>("GridListReorderGroup");

export type GridListDndContextValue = {
  listName?: string | undefined;
  dragValue: string;
  dragLabel: string;
  hasDropTarget: boolean;
  dropTarget: GridListDropTarget | null;
  listDropTarget: boolean;
  startDrag: (value: string, label: string) => void;
  setDropTarget: (target: GridListDropTarget | null) => void;
  setDropAtEnd: () => void;
  commitDrop: () => void;
  endDrag: () => void;
  moveItem: (value: string, delta: -1 | 1) => void;
  /** Starts a keyboard move session: arrows retarget, Enter drops, Escape cancels. */
  beginKeyboardMove: (value: string) => void;
  retargetKeyboardMove: (direction: "up" | "down" | "left" | "right") => void;
  commitKeyboardMove: () => void;
  cancelKeyboardMove: () => void;
  /** True while a move started by clicking the drag handle waits for its destination. */
  placing: boolean;
  startPlacing: (value: string) => void;
  /** Moves the row being placed to the position of row `value`, or to the end with null. */
  place: (value: string | null) => void;
};

export const [GridListDndContext, , useOptionalGridListDndContext] =
  createRequiredContext<NonNullable<ReturnType<typeof useGridListDrag>>>("GridList");

export type GridListItemContextValue = {
  value: string;
  label: string;
  listName?: string | undefined;
  moving: boolean;
  reorderable: boolean;
};

export const [GridListItemContext, , useOptionalGridListItemContext] =
  createRequiredContext<GridListItemContextValue>("GridListItem");

/**
 * A row's content wrapped in its gridcell. With `as={Fragment}` the row is the
 * single child element, so the cell goes inside that child instead.
 */
export function rowCell(as: ElementType | undefined, children: ReactNode, slot: string) {
  if (as === Fragment && isValidElement<{ children?: ReactNode }>(children)) {
    return cloneElement(
      children,
      undefined,
      <div role="gridcell" data-comp0={slot}>
        {children.props.children}
      </div>,
    );
  }
  return (
    <div role="gridcell" data-comp0={slot}>
      {children}
    </div>
  );
}
