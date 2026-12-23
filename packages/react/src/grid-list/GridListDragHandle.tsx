import { type ComponentProps, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { dataAttr } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  useOptionalGridListDndContext,
  useOptionalGridListItemContext,
} from "./grid-list-shared.js";

const keyboardMoveDirections = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
} as const;

export type GridListDragHandleProps = ComponentProps<"button"> & AsProp;

/** Optional labelled drag affordance and keyboard reorder control inside a GridListItem. */
export function GridListDragHandle({
  as,
  onBlur,
  onClick,
  onKeyDown,
  ...props
}: GridListDragHandleProps) {
  const item = useOptionalGridListItemContext();
  const drag = useOptionalGridListDndContext();
  if (!drag || !item?.reorderable) return null;
  const { moving } = item;

  const Part = partElement(as, "button");
  return (
    <Part
      {...props}
      tabIndex={-1}
      type={as === undefined || as === "button" ? "button" : undefined}
      draggable={true}
      aria-label={props["aria-label"] ?? `Reorder ${item.label}`}
      aria-keyshortcuts={props["aria-keyshortcuts"] ?? "Alt+ArrowUp Alt+ArrowDown"}
      data-dragging={dataAttr(moving)}
      data-comp0="grid-list-drag-handle"
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          if (moving) drag.store.session()?.commitKeyboardMove();
          else drag.store.session()?.beginKeyboardMove(item.value);
          return;
        }
        if (!moving) return;
        const direction = keyboardMoveDirections[event.key as keyof typeof keyboardMoveDirections];
        if (direction) {
          event.preventDefault();
          event.stopPropagation();
          drag.store.session()?.retargetKeyboardMove(direction);
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          drag.store.session()?.cancelKeyboardMove();
        }
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // A pointer click picks the row up (or puts it back) for the next click to place.
        if (event.detail !== 0) {
          if (moving) drag.store.session()?.cancelKeyboardMove();
          else drag.store.session()?.startPlacing(item.value);
          return;
        }
        // Assistive technology can activate the button with a synthesized
        // click that never produces key events.
        if (moving) drag.store.session()?.commitKeyboardMove();
        else drag.store.session()?.beginKeyboardMove(item.value);
      }}
      onBlur={(event: FocusEvent<HTMLButtonElement>) => {
        onBlur?.(event);
        // Focus leaves on the way to the destination of a click-to-place move.
        const session = drag.store.session();
        if (moving && !session?.placing) session?.cancelKeyboardMove();
      }}
    />
  );
}
