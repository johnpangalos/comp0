import {
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { DRAG_DISTANCE, useClickToPlace } from "../internal/click-to-place.js";
import { useFloatingPanelContext, type FloatingPanelPosition } from "./floating-panel-shared.js";

const MOVE_STEP = 16;

export type FloatingPanelDragHandleProps = ComponentProps<"button"> & AsProp;

export function FloatingPanelDragHandle({
  as,
  disabled,
  onBlur,
  onClick,
  onKeyDown,
  onPointerCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  ref,
  ...props
}: FloatingPanelDragHandleProps) {
  const panel = useFloatingPanelContext("FloatingPanelDragHandle");
  const keyboardPosition = useRef<FloatingPanelPosition | null>(null);

  const handleRef = useRef<HTMLButtonElement | null>(null);
  const press = useRef<{ x: number; y: number; dragged: boolean } | null>(null);
  const [placing, setPlacing] = useState(false);

  const beginKeyboardMove = (byClick = false) => {
    const position = panel.getPosition();
    if (!position) return;
    keyboardPosition.current = position;
    panel.setMoving(true);
    setPlacing(byClick);
    let instructions =
      "Moving panel. Use the arrow keys to make changes, Enter or Space to finish, Escape to cancel.";
    if (byClick) {
      instructions =
        "Moving panel. Click where the move handle should go, or use the arrow keys. Escape cancels.";
    }
    panel.announce(instructions);
  };
  const commitKeyboardMove = () => {
    const position = panel.getPosition();
    keyboardPosition.current = null;
    setPlacing(false);
    panel.setMoving(false);
    if (position) {
      panel.announce(
        `Panel moved to ${Math.round(position.x)} pixels from the left and ${Math.round(position.y)} pixels from the top.`,
      );
    }
  };
  const cancelKeyboardMove = () => {
    const position = keyboardPosition.current;
    if (!position) return;
    keyboardPosition.current = null;
    setPlacing(false);
    panel.setPosition(position);
    panel.setMoving(false);
    panel.announce("Panel movement cancelled.");
  };

  useClickToPlace({
    placing,
    enabled: panel.open && !disabled,
    handle: handleRef,
    controls: "label, [data-floating-panel-no-drag]",
    place: panel.moveBy,
    finish() {
      // The place was announced by the move itself.
      keyboardPosition.current = null;
      setPlacing(false);
      panel.setMoving(false);
    },
    cancel: cancelKeyboardMove,
  });
  const composedRef = useComposedRefs(handleRef, ref);

  const isNativeButton = as === undefined || as === "button";
  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="floating-panel-drag-handle"
      {...props}
      ref={composedRef}
      type={isNativeButton ? (props.type ?? "button") : undefined}
      disabled={disabled}
      aria-label={props["aria-label"] ?? "Move panel"}
      aria-keyshortcuts={
        props["aria-keyshortcuts"] ?? "Enter Space ArrowLeft ArrowRight ArrowUp ArrowDown Escape"
      }
      data-moving={dataAttr(panel.moving)}
      style={{ touchAction: "none", ...props.style }}
      onBlur={(event: FocusEvent<HTMLButtonElement>) => {
        onBlur?.(event);
        // Clicking the destination moves focus, so it must not cancel a move begun by a click.
        if (!event.defaultPrevented && !placing && keyboardPosition.current) cancelKeyboardMove();
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented || disabled) return;
        if (event.detail === 0) {
          if (keyboardPosition.current) commitKeyboardMove();
          else beginKeyboardMove();
          return;
        }
        const pressed = press.current;
        press.current = null;
        if (!pressed || pressed.dragged) return;
        event.currentTarget.focus();
        beginKeyboardMove(true);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || disabled) return;
        if (event.key === "Tab" && placing) commitKeyboardMove();
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (keyboardPosition.current) commitKeyboardMove();
          else beginKeyboardMove();
          return;
        }
        if (event.key === "Escape" && keyboardPosition.current) {
          event.preventDefault();
          cancelKeyboardMove();
          return;
        }
        if (!keyboardPosition.current) return;
        if (event.key === "ArrowLeft") panel.moveBy(-MOVE_STEP, 0);
        else if (event.key === "ArrowRight") panel.moveBy(MOVE_STEP, 0);
        else if (event.key === "ArrowUp") panel.moveBy(0, -MOVE_STEP);
        else if (event.key === "ArrowDown") panel.moveBy(0, MOVE_STEP);
        else return;
        event.preventDefault();
      }}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(event);
        if (event.defaultPrevented || disabled) return;
        const startingPosition = keyboardPosition.current;
        // A second click on the handle only ends the move.
        press.current = { x: event.clientX, y: event.clientY, dragged: Boolean(startingPosition) };
        if (startingPosition) {
          keyboardPosition.current = null;
          setPlacing(false);
          panel.setPosition(startingPosition);
          panel.setMoving(false);
        }
        panel.startPointerMove(event, startingPosition ?? undefined);
      }}
      onPointerMove={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerMove?.(event);
        const pressed = press.current;
        if (pressed) {
          const distance = Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y);
          if (distance >= DRAG_DISTANCE) pressed.dragged = true;
        }
        if (!event.defaultPrevented) panel.continuePointerMove(event);
      }}
      onPointerUp={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerUp?.(event);
        if (!event.defaultPrevented) panel.finishPointerMove(event);
      }}
      onPointerCancel={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerCancel?.(event);
        panel.cancelPointerMove(event);
      }}
    />
  );
}
