import { useState } from "react";
import { useControllableState, type ControllableStateOptions } from "@comp0/core";
import { sameOrder } from "./same-order.js";
import { createValueStore, useOptionalStoreSelector, type ValueStore } from "./value-store.js";

export type Selection = ValueStore<ReadonlySet<string>>;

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
    selection: createValueStore(selectionKeys(value)),
  }));
  // Parent renders often recreate the same list. Keep the existing subscriptions
  // until the controlled values change, including switches to uncontrolled state.
  const previous = source.controlled;
  if (
    controlled !== previous &&
    !(Array.isArray(previous) && Array.isArray(controlled) && sameOrder(previous, controlled))
  ) {
    setSource({ controlled, selection: createValueStore(selectionKeys(value)) });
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

export function useSelected(selection: Selection | undefined, key: string | undefined) {
  return useOptionalStoreSelector(selection, (keys) => key !== undefined && !!keys?.has(key));
}
