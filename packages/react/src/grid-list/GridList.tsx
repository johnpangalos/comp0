import {
  useRef,
  type ComponentProps,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { useCollectionPass } from "../internal/collection-pass.js";
import { useCollectionFocusRecovery } from "../internal/collection-focus-recovery.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  type SelectionChange,
  useSingleOrMultipleSelection,
} from "../internal/multiple-selection.js";
import { VisuallyHidden } from "../visually-hidden/VisuallyHidden.js";
import { useGridListDrag } from "./grid-list-drag.js";
import { groupDndContext, groupDropPreviewLabel } from "./grid-list-group-dnd.js";
import {
  GridListDndContext,
  GridListContext,
  useOptionalGridListReorderGroupContext,
} from "./grid-list-shared.js";
import { useGridListKeyboard } from "./useGridListKeyboard.js";
import { useGridListPlacing } from "./useGridListPlacing.js";
import { canMoveRow, useGridListReorder } from "./useGridListReorder.js";
import { useGridListRows } from "./useGridListRows.js";

type SingleGridListProps<T extends string> = {
  type?: "single" | undefined;
  value?: T | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  /** Receives the selected row value rather than a DOM ChangeEvent. */
  onChange?: ((value: T) => void) | undefined;
};

type MultipleGridListProps<T extends string> = {
  /** Lets every row be toggled on its own; the value is a list. */
  type: "multiple";
  value?: T[] | undefined;
  defaultValue?: NoInfer<T>[] | undefined;
  /** Receives the next list of selected row values. */
  onChange?: ((value: T[]) => void) | undefined;
};

export type GridListProps<T extends string = string> = Omit<
  ComponentProps<"div">,
  "defaultValue" | "onChange"
> &
  AsProp & {
    /** Column key when this list is inside GridListReorderGroup. */
    name?: string | undefined;
    /** Receives the full new order of row values; providing it makes rows draggable and movable with Alt+Arrow keys. */
    onReorder?: ((values: string[]) => void) | undefined;
    /** Vetoes a proposed order before it is offered: blocked drop positions show no drop preview and blocked keyboard moves are announced but not applied. */
    canReorder?: ((values: string[], moved: string) => boolean) | undefined;
  } & (SingleGridListProps<T> | MultipleGridListProps<T>);

export function GridList<T extends string = string>({
  as,
  name,
  value,
  defaultValue,
  canReorder,
  onChange,
  type = "single",
  onDragLeave,
  onDragOver,
  onDrop,
  onKeyDown,
  onFocus,
  onBlur,
  onClick,
  onReorder,
  children,
  ref,
  ...props
}: GridListProps<T>) {
  const reorderGroup = useOptionalGridListReorderGroupContext();
  if (reorderGroup && !name) {
    throw new Error("GridList inside GridListReorderGroup requires a name matching its value key.");
  }
  if (reorderGroup && name && !reorderGroup.hasList(name)) {
    throw new Error(`GridList name "${name}" is missing from GridListReorderGroup.value.`);
  }
  if (reorderGroup && (onReorder || canReorder)) {
    throw new Error(
      `GridList "${name}" cannot use onReorder or canReorder inside GridListReorderGroup because the group owns its complete order.`,
    );
  }
  const {
    selection,
    selectedValues,
    select: setSelected,
  } = useSingleOrMultipleSelection({
    type,
    value,
    defaultValue,
    onChange: onChange as SelectionChange,
  });
  const { collection, context, seed, activateRow, focusRow, refocusAfterReorder } = useGridListRows(
    {
      selection,
      selectedValues,
      select: setSelected,
      name,
      group: reorderGroup,
    },
  );
  const pass = useCollectionPass(seed, children);
  const recovery = useCollectionFocusRecovery(collection, focusRow);
  const { registerList, unregisterList } = reorderGroup ?? {};
  const listRef = (element: HTMLElement | null) => {
    if (!name || !element || !registerList || !unregisterList) return;
    registerList(name, element);
    return () => unregisterList(name, element);
  };
  const element = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(element, listRef, ref);
  const local = useGridListReorder({ collection, onReorder, canReorder, refocusAfterReorder });
  useGridListPlacing({
    placing: Boolean(local.dnd?.placing),
    movable: () => canMoveRow(collection, local.dnd?.dragValue),
    lists: () => [element.current],
    cancel: () => local.dnd?.cancelKeyboardMove(),
  });

  let dnd = local.dnd;
  let dropPreviewLabel = local.dropPreviewLabel;
  if (reorderGroup && name) {
    dnd = groupDndContext(reorderGroup, name);
    dropPreviewLabel = groupDropPreviewLabel(reorderGroup, name);
  }
  const drag = useGridListDrag(dnd);
  const handleKeyDown = useGridListKeyboard({
    collection,
    dnd,
    focusRow,
    activateRow,
    select: setSelected,
  });

  const Part = partElement(as, "div");
  return (
    <GridListContext value={context}>
      <GridListDndContext value={drag}>
        {pass}
        <Part
          data-comp0="grid-list"
          {...props}
          ref={composedRef}
          role="grid"
          aria-multiselectable={type === "multiple" || undefined}
          onFocus={(event) => {
            onFocus?.(event);
            recovery.onFocus(event);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            recovery.onBlur(event);
          }}
          data-drop-target={dataAttr(dnd?.listDropTarget)}
          data-drop-preview={dropPreviewLabel || undefined}
          onDragLeave={(event: DragEvent<HTMLDivElement>) => {
            onDragLeave?.(event);
            if (event.defaultPrevented || !dnd) return;
            // Leaving the grid entirely clears the drop preview.
            const next = event.relatedTarget;
            const ownerWindow = event.currentTarget.ownerDocument.defaultView;
            if (
              !ownerWindow ||
              !(next instanceof ownerWindow.Node) ||
              !event.currentTarget.contains(next)
            ) {
              dnd.setDropTarget(null);
            }
          }}
          onDragOver={(event: DragEvent<HTMLDivElement>) => {
            onDragOver?.(event);
            if (event.defaultPrevented || !dnd?.dragValue) return;
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
            dnd.setDropAtEnd();
          }}
          onDrop={(event: DragEvent<HTMLDivElement>) => {
            onDrop?.(event);
            if (event.defaultPrevented || !dnd?.dragValue) return;
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            dnd.commitDrop();
          }}
          onClick={(event: MouseEvent<HTMLDivElement>) => {
            onClick?.(event);
            // A click on the list itself, past its rows, places the row at the end.
            if (event.defaultPrevented || event.target !== event.currentTarget) return;
            if (dnd?.placing) dnd.place(null);
          }}
          onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
            onKeyDown?.(event);
            if (event.defaultPrevented) return;
            if (dnd?.placing && event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              dnd.cancelKeyboardMove();
              return;
            }
            handleKeyDown(event);
          }}
        >
          {children}
        </Part>
        {/* Outside the grid element: role="grid" only permits row children. */}
        {onReorder && <VisuallyHidden aria-live="polite">{local.announcement}</VisuallyHidden>}
      </GridListDndContext>
    </GridListContext>
  );
}
