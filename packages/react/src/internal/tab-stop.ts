import { keyedListeners } from "./value-store.js";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { createValueStore, type ValueStore } from "./value-store.js";
import {
  useControllableState,
  type ControllableStateOptions,
  type Collection,
  type CollectionItem,
} from "@comp0/core";
import { useCollectionBatch } from "./collection-batch.js";
import { type CollectionSeed } from "./collection-pass.js";

/**
 * The first of `preferred` that is registered and enabled, else the first enabled item in
 * document order. Before any item registers (and on the server) it is resolved the same way
 * against `seed` when the root's items filled it, else it is the first non-empty preferred key.
 * The common case is one O(1) lookup per preferred key; only the fallback reads document order.
 */
function resolveTabStop<TItem extends CollectionItem<Element>>(
  collection: Collection<TItem>,
  preferred: readonly string[],
  seed: CollectionSeed,
) {
  for (const key of preferred) {
    const item = key ? collection.get(key) : undefined;
    if (!item || item.disabled) continue;
    seed.clear();
    return key;
  }
  const items = collection.items();
  if (items.length === 0) return seed.resolve(preferred) ?? preferred.find(Boolean) ?? "";
  // Registered elements are the source of truth from here on. Dropping the seed here rather
  // than in an effect also covers items React hydrates late, inside a Suspense boundary.
  seed.clear();
  return items.find((item) => !item.disabled)?.key ?? "";
}

/**
 * The owner's selected key, numbered each time it changes. A recorded focus remembers the
 * selection it was made under, so a selection that returns later (a → c → a) cannot revive it.
 */
export type TabStopSelection = { value: string; epoch: number };

/** For owners without a selection, such as Menubar. */
export const NO_SELECTION: TabStopSelection = { value: "", epoch: 0 };

/**
 * Numbers the owner's selection during render (adjusting state, so no effect or extra commit).
 * The result is stable until `selected` changes, so passing it through context re-renders items
 * only when the selection does.
 *
 * An owner that clears its focus record when focus leaves (Tabs) passes `keepFocusRecord`: the
 * record cannot go stale there, and a selection changed from outside must leave the stop on the
 * item that holds focus.
 */
export function useTabStopSelection(selected: string, keepFocusRecord = false) {
  const [selection, setSelection] = useState<TabStopSelection>({ value: selected, epoch: 0 });
  if (selection.value === selected) return selection;
  const epoch = keepFocusRecord ? selection.epoch : selection.epoch + 1;
  const next = { value: selected, epoch };
  setSelection(next);
  return next;
}

/**
 * For a collection whose items nest (Tree): the key of the item that contains `key`, if any. A
 * recorded or selected item that is out of reach (inside a collapsed group) then hands the stop
 * to its nearest ancestor in reach instead of the first item. It is read only while resolving,
 * and must answer from the root's stable stores, never from render state.
 */
export type ParentOf = (key: string) => string | null | undefined;

/** The owner's handle on a fine-grained tab stop: items read it with `useIsTabStop`. */
export type TabStopStore = {
  subscribe: (listener: () => void) => () => void;
  subscribeKey: (key: string, listener: () => void) => () => void;
  /** The key of the one item rendered with tabIndex 0 under `selection`. */
  get: (selection: TabStopSelection) => string;
  /**
   * Records the item that holds focus or was chosen, under the selection current at the time.
   * The stop follows it while it stays enabled and the selection does not change; clearing the
   * selection keeps it. A composite with arrow-focusable disabled items can opt in for that
   * focus record; the default entry stop still comes from the first enabled item.
   */
  focus: (key: string, selection: TabStopSelection, options?: { allowDisabled: boolean }) => void;
  /**
   * Drops the record when it names `key`, for an owner whose record never expires with a
   * selection (TagGroup): a removed item that comes back later must not take the stop back.
   */
  forget: (key: string) => void;
};

/** The store as its owner sees it: `activate` is the layout effect that pauses it during teardown. */
type OwnedTabStopStore = TabStopStore & { activate: () => () => void };

function createTabStopStore<TItem extends CollectionItem<Element>>(
  collection: Collection<TItem>,
  seed: CollectionSeed,
  parentOf: ParentOf | undefined,
  schedule: ReturnType<typeof useCollectionBatch>,
): OwnedTabStopStore {
  const listeners = new Set<() => void>();
  const keyed = keyedListeners<string>();
  let subscriberCount = 0;
  let active = true;
  let focused = { key: "", epoch: 0, allowDisabled: false };
  // Valid only while subscribed to the collection, which is what invalidates it.
  let cached: { selection: TabStopSelection; key: string } | null = null;
  let unsubscribeCollection: (() => void) | null = null;
  const ensureCollection = () => {
    unsubscribeCollection ??= collection.subscribe(() => {
      schedule(notifyAll);
    });
  };
  const releaseCollection = () => {
    if (subscriberCount > 0 || !unsubscribeCollection) return;
    unsubscribeCollection();
    unsubscribeCollection = null;
    cached = null;
  };
  const notifyAll = () => {
    const previous = cached;
    cached = null;
    if (!active) return;
    if (previous) {
      const nextKey = resolve(previous.selection);
      cached = { selection: previous.selection, key: nextKey };
      if (nextKey !== previous.key) {
        keyed.notify(previous.key);
        keyed.notify(nextKey);
      }
      for (const listener of listeners) listener();
      return;
    }
    keyed.notifyAll();
    for (const listener of listeners) listener();
  };
  const resolve = (selection: TabStopSelection) => {
    // Selecting the item that holds the record keeps the record current, so clearing that
    // selection afterwards leaves the stop on it. Idempotent, like the seed writes below.
    if (focused.key && focused.key === selection.value && focused.epoch < selection.epoch) {
      focused = { ...focused, epoch: selection.epoch };
    }
    let key = "";
    if (focused.epoch === selection.epoch) key = focused.key;
    // A record survives one change of selection, and only when that change cleared it.
    else if (!selection.value && focused.epoch === selection.epoch - 1) key = focused.key;
    if (key && focused.allowDisabled && collection.get(key)) {
      seed.clear();
      return key;
    }
    return resolveTabStop(collection, [...lineage(key), ...lineage(selection.value)], seed);
  };
  // The key followed by the items that contain it, nearest first, so a preferred item that is out
  // of reach hands the stop to its nearest ancestor in reach before anything else.
  const lineage = (key: string) => {
    if (!parentOf) return [key];
    const keys: string[] = [];
    for (let current = key; current && !keys.includes(current); current = parentOf(current) ?? "") {
      keys.push(current);
    }
    return keys;
  };
  return {
    activate() {
      // The owner's layout cleanup runs before its items unregister. Their external-store
      // subscriptions can still be live, so suppress the fanout during whole-owner teardown.
      // Layout effects may also reconnect, such as when a hidden Activity becomes visible.
      if (!active) {
        active = true;
        cached = null;
        notifyAll();
      }
      return () => {
        active = false;
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      subscriberCount += 1;
      ensureCollection();
      return () => {
        listeners.delete(listener);
        subscriberCount -= 1;
        releaseCollection();
      };
    },
    subscribeKey(key, listener) {
      const unsubscribe = keyed.subscribe(key, listener);
      subscriberCount += 1;
      ensureCollection();
      return () => {
        unsubscribe();
        subscriberCount -= 1;
        releaseCollection();
      };
    },
    get(selection) {
      if (!unsubscribeCollection) return resolve(selection);
      if (cached?.selection !== selection) cached = { selection, key: resolve(selection) };
      return cached.key;
    },
    focus(key, selection, { allowDisabled } = { allowDisabled: false }) {
      if (
        focused.key === key &&
        focused.epoch === selection.epoch &&
        focused.allowDisabled === allowDisabled
      )
        return;
      const previous = cached;
      focused = { key, epoch: selection.epoch, allowDisabled };
      cached = null;
      if (!active) return;
      if (previous && previous.selection === selection) {
        const nextKey = resolve(selection);
        cached = { selection, key: nextKey };
        if (nextKey !== previous.key) {
          keyed.notify(previous.key);
          keyed.notify(nextKey);
        }
        for (const listener of listeners) listener();
        return;
      }
      notifyAll();
    },
    forget(key) {
      if (!key || focused.key !== key) return;
      focused = { ...focused, key: "" };
      notifyAll();
    },
  };
}

/**
 * The one collection item rendered with tabIndex 0. It lives outside React state, so moving it
 * re-renders only the items whose `useIsTabStop` answer changes instead of every item that
 * reads the owner's context. Registration, unregistration, and an item's own `disabled` change
 * all notify it, and the stop is resolved once per change and cached, so each item's snapshot
 * is O(1). Pass the root's `seed` so the stop is already resolved on the server.
 *
 * Keep item registration stable (a ref callback must not depend on a context value that changes
 * with the stop), or every stop move re-registers every item and each notification recomputes
 * the snapshot. Pass `parentOf` for a collection whose items nest.
 */
export function useTabStopStore<TItem extends CollectionItem<Element>>(
  collection: Collection<TItem>,
  seed: CollectionSeed,
  parentOf?: ParentOf,
): TabStopStore {
  const schedule = useCollectionBatch();
  const [store] = useState(() => createTabStopStore(collection, seed, parentOf, schedule));
  useLayoutEffect(() => store.activate(), [store]);
  return store;
}

export type ItemSelection = ValueStore<TabStopSelection>;

/** Controlled changes replace the snapshot during render. Uncontrolled input updates only
 * the options whose selection or tab stop changed. Reset on a control mode switch. */
export function useItemSelection(
  options: ControllableStateOptions<string>,
  keepFocusRecord = false,
) {
  const [selected, change, { controlled }] = useControllableState(options);
  const snapshot = useTabStopSelection(selected, keepFocusRecord);
  const [source, setSource] = useState(() => ({
    controlled,
    snapshot,
    store: createValueStore(snapshot),
  }));
  if (source.controlled !== controlled || (controlled && source.snapshot !== snapshot)) {
    setSource({ controlled, snapshot, store: createValueStore(snapshot) });
  }
  const { store } = source;
  const select = (key: string) => {
    const previous = store.get();
    if (!controlled && previous.value !== key) {
      let epoch = previous.epoch;
      if (!keepFocusRecord) epoch++;
      store.set({ value: key, epoch });
    }
    change(key);
  };
  return [store, select] as const;
}

const subscribeToNothing = () => () => {};

/** Pass null when focus stays in an input and no item can be the tab stop. */
export function useIsTabStop(
  store: TabStopStore | null,
  key: string,
  selection: TabStopSelection | ItemSelection = NO_SELECTION,
) {
  const subscribe = (listener: () => void) => {
    if (!store) return subscribeToNothing();
    const stop = store.subscribeKey(key, listener);
    if (!("get" in selection)) return stop;
    const unselect = selection.subscribe(listener);
    return () => {
      stop();
      unselect();
    };
  };
  const isTabStop = () => {
    if ("get" in selection) return store?.get(selection.get()) === key;
    return store?.get(selection) === key;
  };
  return useSyncExternalStore(subscribe, isTabStop, isTabStop);
}
