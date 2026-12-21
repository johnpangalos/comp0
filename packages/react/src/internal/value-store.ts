import { useState, useSyncExternalStore } from "react";

export type ValueStore<T> = ReturnType<typeof createValueStore<T>>;

type Listener = () => void;

/** Most keys have one subscriber. Multiple views of the same key share a set. */
export function keyedListeners<T>() {
  const groups = new Map<T, Listener | Set<Listener>>();

  function notify(key: T) {
    const group = groups.get(key);
    if (!group) return;
    if (typeof group === "function") group();
    else for (const listener of group) listener();
  }

  return {
    subscribe(key: T, listener: Listener) {
      const current = groups.get(key);
      if (!current) groups.set(key, listener);
      else if (typeof current === "function") groups.set(key, new Set([current, listener]));
      else current.add(listener);
      return () => {
        const group = groups.get(key);
        if (group === listener) groups.delete(key);
        else if (group instanceof Set) {
          group.delete(listener);
          if (!group.size) groups.delete(key);
        }
      };
    },
    notify,
    notifyAll() {
      for (const key of groups.keys()) notify(key);
    },
  };
}

/** Event-driven state shared by parts. Each part subscribes to just its own answer. */
export function createValueStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  let keyed: ReturnType<typeof keyedListeners<T>> | undefined;
  return {
    get: () => value,
    set(next: T) {
      if (Object.is(value, next)) return;
      const previous = value;
      value = next;
      keyed?.notify(previous);
      keyed?.notify(next);
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    subscribeValue(target: T, listener: () => void) {
      keyed ??= keyedListeners<T>();
      return keyed.subscribe(target, listener);
    },
  };
}

export function useValueStore<T>(initial: T) {
  const [store] = useState(() => createValueStore(initial));
  return store;
}

export type ReadableStore<T> = {
  get: () => T;
  subscribe: (listener: () => void) => () => void;
};

export function useStoreSelector<T, R>(store: ReadableStore<T>, select: (value: T) => R) {
  const snapshot = () => select(store.get());
  return useSyncExternalStore(store.subscribe, snapshot, snapshot);
}

const subscribeToNothing = () => () => {};

export function useOptionalStoreSelector<T, R>(
  store: ReadableStore<T> | undefined,
  select: (value: T | undefined) => R,
) {
  const read = () => select(store?.get());
  return useSyncExternalStore(store?.subscribe ?? subscribeToNothing, read, read);
}

/** O(1) subscription for `Object.is(store.get(), target)`: only the previous and next matching keys fire. */
export function useStoreMatch<T>(store: ValueStore<T>, target: T) {
  const subscribe = (listener: () => void) => store.subscribeValue(target, listener);
  const read = () => Object.is(store.get(), target);
  return useSyncExternalStore(subscribe, read, read);
}

export function useOptionalStoreMatch<T>(store: ValueStore<T> | undefined, target: T) {
  const subscribe = (listener: () => void) =>
    store ? store.subscribeValue(target, listener) : subscribeToNothing();
  const read = () => (store ? Object.is(store.get(), target) : false);
  return useSyncExternalStore(subscribe, read, read);
}

/** O(1) subscription matching either of two scalar targets (e.g. a graph link's endpoints). */
export function useOptionalStoreMatchPair<T>(
  store: ValueStore<T> | undefined,
  first: T,
  second: T,
) {
  const subscribe = (listener: () => void) => {
    if (!store) return subscribeToNothing();
    const unsubFirst = store.subscribeValue(first, listener);
    if (Object.is(first, second)) return unsubFirst;
    const unsubSecond = store.subscribeValue(second, listener);
    return () => {
      unsubFirst();
      unsubSecond();
    };
  };
  const read = () => {
    if (!store) return false;
    const current = store.get();
    return Object.is(current, first) || Object.is(current, second);
  };
  return useSyncExternalStore(subscribe, read, read);
}
