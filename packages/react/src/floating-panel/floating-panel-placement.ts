import { useEffect, useEffectEvent, useRef } from "react";

/** A press that travels less than this many pixels is a click rather than a drag. */
export const DRAG_DISTANCE = 4;

/** Whether an element uses pointer gestures itself, so the panel leaves them to it. */
export function ownsPointerGesture(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(
      target.closest(
        "button, a, input, select, textarea, label, [contenteditable], [data-floating-panel-no-drag]",
      ),
    )
  );
}

type ClickToPlaceOptions = {
  /** Whether a click on a handle is waiting for the click that says where. */
  placing: boolean;
  /** Whether the panel is open; closing it ends the wait. */
  open: boolean;
  handle: { current: HTMLElement | null };
  /** Receives the distance from the handle's center to the clicked point. */
  place: (x: number, y: number) => void;
  finish: () => void;
};

/**
 * The alternative to dragging a handle: after a click on it, the next click says where
 * the handle should go. A click on a control keeps the panel as it is and does what the
 * control does, and a drag that starts elsewhere ends the wait without placing anything.
 */
export function useClickToPlace({ placing, open, handle, place, finish }: ClickToPlaceOptions) {
  const press = useRef<{ x: number; y: number } | null>(null);
  const onClick = useEffectEvent((event: MouseEvent) => {
    const element = handle.current;
    if (!element || event.detail === 0 || element.contains(event.target as Node)) return;
    const pressed = press.current;
    const dragged =
      pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) >= DRAG_DISTANCE;
    if (!dragged && !ownsPointerGesture(event.target)) {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      place(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2);
    }
    finish();
  });

  const onClose = useEffectEvent(finish);

  useEffect(() => {
    if (!placing) return;
    if (!open) {
      onClose();
      return;
    }
    const ownerDocument = handle.current?.ownerDocument;
    press.current = null;
    const pointerdown = (event: PointerEvent) => {
      press.current = { x: event.clientX, y: event.clientY };
    };
    const click = (event: MouseEvent) => onClick(event);
    ownerDocument?.addEventListener("pointerdown", pointerdown, true);
    ownerDocument?.addEventListener("click", click, true);
    return () => {
      ownerDocument?.removeEventListener("pointerdown", pointerdown, true);
      ownerDocument?.removeEventListener("click", click, true);
    };
  }, [placing, open, handle]);
}
