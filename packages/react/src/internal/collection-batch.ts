import { useLayoutEffect, useReducer, useState } from "react";

/**
 * Registration changes happen in child refs and layout effects. Invalidate caches
 * immediately, but let the owner publish the final order once in its layout effect.
 * A child can update alone, so the first change also schedules an owner commit.
 * Core subscriptions and user input (focus, selection) stay synchronous.
 */
export function useCollectionBatch() {
  const [, wake] = useReducer((version: number) => version + 1, 0);
  const [batch] = useState(() => {
    let pending: (() => void) | undefined;
    let mounted = false;
    return {
      mount() {
        mounted = true;
        return () => {
          mounted = false;
          pending = undefined;
        };
      },
      schedule(publish: () => void) {
        if (!mounted || pending) return;
        pending = publish;
        wake();
      },
      flush() {
        const publish = pending;
        pending = undefined;
        publish?.();
      },
    };
  });
  useLayoutEffect(() => batch.mount(), [batch]);
  useLayoutEffect(() => batch.flush());
  return batch.schedule;
}
