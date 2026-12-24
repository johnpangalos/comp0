import { useEffect, useEffectEvent, useRef } from "react";
import { isInteractiveTarget } from "./interactive-target.js";

/** A press that travels less than this many pixels is a click rather than a drag. */
export const DRAG_DISTANCE = 4;

type ClickToPlaceOptions = {
  /** Whether a click on the handle is waiting for the click that says where. */
  placing: boolean;
  /** False once the handle can no longer be used, which ends the wait. */
  enabled?: boolean;
  handle: { current: HTMLElement | null };
  /** What keeps its own click, besides interactive elements. */
  controls?: string;
  /** Receives the distance from the handle's center to the clicked point. */
  place: (x: number, y: number) => void;
  /** The wait is over, whether or not something was placed. */
  finish: () => void;
  /** Escape was pressed, wherever the focus is. */
  cancel: () => void;
};

/**
 * The alternative to dragging a handle: after a click on it, the next click says where
 * the handle should go. A click on a control only does what the control does, and a drag
 * that starts elsewhere ends the wait without placing anything.
 */
export function useClickToPlace({
  placing,
  enabled = true,
  handle,
  controls = "label",
  place,
  finish,
  cancel,
}: ClickToPlaceOptions) {
  const press = useRef<{ x: number; y: number } | null>(null);
  const onClick = useEffectEvent((event: MouseEvent) => {
    const element = handle.current;
    // At the document, an event from a shadow root has the host as its target.
    const path = event.composedPath();
    if (!element || event.detail === 0 || path.includes(element)) return;
    const pressed = press.current;
    const dragged =
      pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) >= DRAG_DISTANCE;
    const onControl = path.some(
      (node) => isInteractiveTarget(node) || (node instanceof Element && node.matches(controls)),
    );
    if (!dragged && !onControl) {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      place(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2);
    }
    finish();
  });
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    // Consumed so the same press does not also dismiss an enclosing layer.
    event.preventDefault();
    cancel();
  });
  const onDisabled = useEffectEvent(finish);

  useEffect(() => {
    if (!placing) return;
    if (!enabled) {
      onDisabled();
      return;
    }
    const ownerDocument = handle.current?.ownerDocument;
    press.current = null;
    const pointerdown = (event: PointerEvent) => {
      press.current = { x: event.clientX, y: event.clientY };
    };
    const click = (event: MouseEvent) => onClick(event);
    const keydown = (event: KeyboardEvent) => onKeyDown(event);
    ownerDocument?.addEventListener("pointerdown", pointerdown, true);
    ownerDocument?.addEventListener("click", click, true);
    ownerDocument?.addEventListener("keydown", keydown, true);
    return () => {
      ownerDocument?.removeEventListener("pointerdown", pointerdown, true);
      ownerDocument?.removeEventListener("click", click, true);
      ownerDocument?.removeEventListener("keydown", keydown, true);
    };
  }, [placing, enabled, handle]);
}
