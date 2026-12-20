import { useState, useSyncExternalStore } from "react";

export type ValueStore<T> = ReturnType<typeof createValueStore<T>>;

/** Event-driven state shared by parts. Each part subscribes to just its own answer. */
export function createValueStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      if (Object.is(value, next)) return;
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useValueStore<T>(initial: T) {
  const [store] = useState(() => createValueStore(initial));
  return store;
}

export function useStoreSelector<T, R>(store: ValueStore<T>, select: (value: T) => R) {
  const snapshot = () => select(store.get());
  return useSyncExternalStore(store.subscribe, snapshot, snapshot);
}

const subscribeToNothing = () => () => {};

export function useOptionalStoreSelector<T, R>(
  store: ValueStore<T> | undefined,
  select: (value: T | undefined) => R,
) {
  const read = () => select(store?.get());
  return useSyncExternalStore(store?.subscribe ?? subscribeToNothing, read, read);
}
