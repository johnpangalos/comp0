import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  useCollectedItem,
  useIsCollectionPass,
  useRenderOrderSeed,
} from "../internal/collection-pass.js";
import { useHydrationRepair } from "../internal/hydration-repair.js";
import { focusableWithin } from "../internal/focusable.js";
import { resolveItemLabel } from "../internal/item-label.js";
import { useIsTabStop } from "../internal/tab-stop.js";
import { useIsItemSelected } from "../internal/multiple-selection.js";
import { useRowPreview } from "./grid-list-drag.js";
import {
  GridListItemContext,
  rowCell,
  useGridListContext,
  useOptionalGridListDndContext,
  type GridListItemContextValue,
} from "./grid-list-shared.js";

function GridListItemPart({
  as,
  id: idProp,
  value,
  disabled,
  draggable,
  textValue,
  children,
  onClick,
  onFocus,
  onDragEnd,
  onDragOver,
  onDragStart,
  onDrop,
  onPointerDownCapture,
  onPointerUpCapture,
  ref,
  ...props
}: GridListItemProps) {
  const gridList = useGridListContext("GridListItem");
  const drag = useOptionalGridListDndContext();
  const preview = useRowPreview(drag?.store, value);
  const dragging = preview === "dragging" || preview === "previewing";
  const target = dragging ? null : preview;
  const dropEdge = target?.dropTarget?.edge;
  const generatedId = useId().replace(/:/g, "");
  const id = idProp ?? `grid-list-row-${generatedId}`;
  const resolvedDisabled = Boolean(disabled);
  const reorderable = Boolean(drag) && !resolvedDisabled && draggable !== false;
  const ariaLabel = props["aria-label"];
  const [crawledLabel, setCrawledLabel] = useState("");
  let label = textValue || undefined;
  if (label === undefined && typeof children === "string") label = children;
  if (label === undefined && crawledLabel) label = crawledLabel;
  if (label === undefined) label = ariaLabel ?? value;
  const itemContext: GridListItemContextValue = {
    value,
    label,
    listName: drag?.listName,
    moving: dragging,
    reorderable,
  };
  const selected = useIsItemSelected(gridList.selection, gridList.selectedValues, value);
  useRenderOrderSeed(gridList.seed, value, resolvedDisabled);
  const isTabStop = useIsTabStop(gridList.tabStops, value, gridList.selection);
  const rowRef = useRef<HTMLElement | null>(null);
  const pointerStartedOnControl = useRef(false);
  // Registration reads the two functions, not the whole context: the composition test in
  // tab-stop.composition.test.tsx keeps a stop move to one commit with no registry changes.
  const { register, unregister } = gridList;
  const registerRow = (element: HTMLElement | null) => {
    if (!element) return;
    register({ key: value, id, textValue: label, element, disabled: resolvedDisabled });
    return () => unregister(value, element);
  };
  const composedRef = useComposedRefs(registerRow, rowRef, ref);
  let tabIndex: number | undefined = -1;
  if (resolvedDisabled) tabIndex = undefined;
  else if (isTabStop) tabIndex = 0;
  // The stop depends on the whole collection, which the server can see in another order.
  useHydrationRepair(
    rowRef,
    { tabindex: tabIndex === undefined ? undefined : String(tabIndex) },
    () => {
      if (!resolvedDisabled) gridList.setFocusedKey(value);
    },
  );

  // Interactive children use the inline-forward arrow instead of Tab, so the
  // grid stays a single tab stop.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    for (const element of focusableWithin(row)) {
      if (element.tabIndex !== -1) element.tabIndex = -1;
    }
    // The ref already registered explicit labels. Only a change to the text
    // we discover in the DOM needs a second registration.
    if (textValue || typeof children === "string") return;
    const resolvedLabel = resolveItemLabel({
      textValue,
      children,
      element: row,
      ariaLabel,
      fallback: value,
    });
    if (resolvedLabel === label) return;
    setCrawledLabel(resolvedLabel);
    register({
      key: value,
      id,
      textValue: resolvedLabel,
      element: row,
      disabled: resolvedDisabled,
    });
  }, [ariaLabel, children, id, label, register, resolvedDisabled, textValue, value]);

  const Part = partElement(as, "div");
  return (
    <GridListItemContext value={itemContext}>
      <Part
        {...props}
        ref={composedRef}
        id={id}
        role="row"
        tabIndex={tabIndex}
        draggable={reorderable || undefined}
        aria-selected={selected}
        aria-disabled={resolvedDisabled || undefined}
        aria-keyshortcuts={reorderable ? "Alt+ArrowUp Alt+ArrowDown" : undefined}
        data-selected={dataAttr(selected)}
        data-disabled={dataAttr(resolvedDisabled)}
        data-dragging={dataAttr(dragging)}
        data-drag-previewing={dataAttr(preview === "previewing")}
        data-drop-before={dataAttr(dropEdge === "before")}
        data-drop-after={dataAttr(dropEdge === "after")}
        data-drop-preview={target?.dragLabel}
        data-value={value}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          if (!event.defaultPrevented && !resolvedDisabled) gridList.setFocusedKey(value);
        }}
        onClick={(event: MouseEvent<HTMLDivElement>) => {
          const dnd = drag?.store.session();
          const ownerWindow = event.currentTarget.ownerDocument.defaultView;
          const target =
            ownerWindow && event.target instanceof ownerWindow.Element ? event.target : null;
          const onControl =
            target !== null &&
            focusableWithin(event.currentTarget).some((el) => el.contains(target));
          if (resolvedDisabled) {
            event.preventDefault();
            // A disabled row does nothing itself but still is a place for another one.
            if (dnd?.placing && !onControl) dnd.place(value);
            return;
          }
          onClick?.(event);
          // Clicking an interactive child performs its action without
          // changing the selection.
          if (event.defaultPrevented || onControl) return;
          if (dnd?.placing) {
            dnd.place(value);
            return;
          }
          gridList.setFocusedKey(value);
          gridList.setSelectedKey(value);
        }}
        onPointerDownCapture={(event: PointerEvent<HTMLDivElement>) => {
          onPointerDownCapture?.(event);
          const ownerWindow = event.currentTarget.ownerDocument.defaultView;
          const target =
            ownerWindow && event.target instanceof ownerWindow.Element ? event.target : null;
          const dragHandle = target?.closest("[data-comp0='grid-list-drag-handle']");
          const startsFromHandle = dragHandle?.closest("[role='row']") === event.currentTarget;
          pointerStartedOnControl.current = Boolean(
            !startsFromHandle &&
            target &&
            focusableWithin(event.currentTarget).some((element) => element.contains(target)),
          );
        }}
        onPointerUpCapture={(event: PointerEvent<HTMLDivElement>) => {
          onPointerUpCapture?.(event);
          pointerStartedOnControl.current = false;
        }}
        onDragStart={(event: DragEvent<HTMLDivElement>) => {
          onDragStart?.(event);
          const dnd = drag?.store.session();
          if (event.defaultPrevented || !reorderable || !dnd) return;
          const ownerWindow = event.currentTarget.ownerDocument.defaultView;
          const eventTarget =
            ownerWindow && event.target instanceof ownerWindow.Element ? event.target : null;
          const dragHandle = eventTarget?.closest("[data-comp0='grid-list-drag-handle']");
          const startsFromHandle = dragHandle?.closest("[role='row']") === event.currentTarget;
          const startsFromControl = focusableWithin(event.currentTarget).some((element) =>
            eventTarget ? element.contains(eventTarget) : false,
          );
          if (!startsFromHandle && startsFromControl) return;
          if (!startsFromHandle && pointerStartedOnControl.current) {
            event.preventDefault();
            pointerStartedOnControl.current = false;
            return;
          }
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", label);
          }
          dnd.startDrag(value, label);
        }}
        onDragOver={(event: DragEvent<HTMLDivElement>) => {
          onDragOver?.(event);
          const dnd = drag?.store.session();
          if (event.defaultPrevented || !dnd?.dragValue) return;
          event.preventDefault();
          if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
          // A live preview relocates the source row under the pointer; keep the
          // pending target instead of flickering it away.
          if (dnd.dragValue === value) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const edge = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
          dnd.setDropTarget({ value, edge });
        }}
        onDrop={(event: DragEvent<HTMLDivElement>) => {
          onDrop?.(event);
          const dnd = drag?.store.session();
          if (event.defaultPrevented || !dnd?.dragValue) return;
          event.preventDefault();
          dnd.commitDrop();
        }}
        onDragEnd={(event: DragEvent<HTMLDivElement>) => {
          onDragEnd?.(event);
          const dnd = drag?.store.session();
          pointerStartedOnControl.current = false;
          // Fires on the source row after both drops and cancelled drags.
          dnd?.endDrag();
        }}
      >
        {rowCell(as, children, "grid-list-cell")}
      </Part>
    </GridListItemContext>
  );
}

export type GridListItemProps = Omit<ComponentProps<"div">, "id"> &
  AsProp & {
    /** This row's selection key. */
    value: string;
    id?: string | undefined;
    disabled?: boolean | undefined;
    /** Overrides the text crawled from children for typeahead. */
    textValue?: string | undefined;
  };

export function GridListItem(props: GridListItemProps) {
  // Inside a collection pass the row only records itself, so the real rows know the whole
  // collection before they render.
  const gridList = useGridListContext("GridListItem");
  const collecting = useIsCollectionPass();
  useCollectedItem(gridList.seed, props.value, props.disabled);
  if (collecting) return null;
  return <GridListItemPart {...props} />;
}
