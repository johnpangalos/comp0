import { useLayoutEffect, useRef, type FocusEvent } from "react";
import { useEventCallback } from "@comp0/core";

/**
 * Hands focus on when a part that holds it leaves the page because the user's own
 * action made it unnecessary, such as an Approve button once the decision landed.
 * Spread the handlers on the part that leaves. `next` runs after the commit that
 * removed it, and only when focus really was lost, so it never takes focus from
 * something else; that is why it also runs inside a busy region.
 */
export function useFocusHandoff(next: () => void) {
  const held = useRef<HTMLElement | null>(null);
  const handOff = useEventCallback(next);

  useLayoutEffect(
    () => () => {
      const element = held.current;
      if (!element) return;
      queueMicrotask(() => {
        const { activeElement, body } = element.ownerDocument;
        if (element.isConnected || (activeElement && activeElement !== body)) return;
        held.current = null;
        handOff();
      });
    },
    [handOff],
  );

  return {
    onFocus(event: FocusEvent<HTMLElement>) {
      held.current = event.target;
    },
    onBlur(event: FocusEvent<HTMLElement>) {
      const element = event.target;
      if (event.relatedTarget) {
        held.current = null;
        return;
      }
      // Leaving the window also blurs, but the document still calls the element active.
      queueMicrotask(() => {
        if (element.isConnected && element.ownerDocument.activeElement !== element) {
          held.current = null;
        }
      });
    },
  };
}
