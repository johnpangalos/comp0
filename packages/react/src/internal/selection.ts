import { keyedListeners } from "./value-store.js";
import { useState, useSyncExternalStore } from "react";
import { useControllableState, type ControllableStateOptions } from "@comp0/core";
import { sameOrder } from "./same-order.js";

export type Selection = ReturnType<typeof createSelectionStore>;

function createSelectionStore(initial: ReadonlySet<string>) {
  let keys = initial;
  const listeners = new Set<() => void>();
  const keyed = keyedListeners<string>();
  return {
    get: () => keys,
    has: (key: string) => keys.has(key),
    set(next: ReadonlySet<string>) {
      if (Object.is(keys, next)) return;
      const previous = keys;
      keys = next;
      for (const key of previous) if (!next.has(key)) keyed.notify(key);
      for (const key of next) if (!previous.has(key)) keyed.notify(key);
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    subscribeKey: keyed.subscribe,
  };
}

function selectionKeys(value: string | string[] | null): ReadonlySet<string> {
  if (value === null) return new Set();
  if (Array.isArray(value)) return new Set(value);
  return new Set([value]);
}

// Keep uncontrolled writes synchronous with the event. A controlled proposal must never
// leak into the committed store, even if a concurrent render is interrupted or rejected.
export function useSelectionState<T extends string | string[] | null>(
  options: ControllableStateOptions<T>,
) {
  const [initial] = useState(options.defaultValue);
  const [value, change, controls] = useControllableState<T>({
    ...options,
    onChange(next) {
      if (!controls.controlled) selection.set(selectionKeys(next));
      options.onChange?.(next);
    },
  });
  const controlled = options.value;
  const [source, setSource] = useState(() => ({
    controlled,
    selection: createSelectionStore(selectionKeys(value)),
  }));
  // Parent renders often recreate the same list. Keep the existing subscriptions
  // until the controlled values change, including switches to uncontrolled state.
  const previous = source.controlled;
  if (
    controlled !== previous &&
    !(Array.isArray(previous) && Array.isArray(controlled) && sameOrder(previous, controlled))
  ) {
    setSource({ controlled, selection: createSelectionStore(selectionKeys(value)) });
  }
  const { selection } = source;
  const state = {
    controlled: controls.controlled,
    reset() {
      if (controls.controlled) return;
      controls.reset();
      selection.set(selectionKeys(initial));
    },
    restore(next: T) {
      if (controls.controlled) return;
      controls.restore(next);
      selection.set(selectionKeys(next));
    },
  };
  return { value, change, state, selection };
}

const subscribeToNothing = () => () => {};

export function useSelected(selection: Selection | undefined, key: string | undefined) {
  const subscribe = (listener: () => void) =>
    selection && key !== undefined ? selection.subscribeKey(key, listener) : subscribeToNothing();
  const read = () => (selection && key !== undefined ? selection.has(key) : false);
  return useSyncExternalStore(subscribe, read, read);
}
