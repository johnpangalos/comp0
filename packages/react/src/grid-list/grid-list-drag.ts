import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { type GridListDndContextValue } from "./grid-list-shared.js";

type Session = GridListDndContextValue | null;

// Only the source and the old and new targets can change their preview. Keep the
// session in React and publish committed changes to those rows (PERFORMANCE.md).
function createDragStore(initial: Session) {
  let current = initial;
  const listeners = new Map<string, Set<() => void>>();
  return {
    session: () => current,
    subscribe(key: string, listener: () => void) {
      let set = listeners.get(key);
      if (!set) {
        set = new Set();
        listeners.set(key, set);
      }
      set.add(listener);
      return () => {
        set.delete(listener);
        if (!set.size) listeners.delete(key);
      };
    },
    publish(next: Session) {
      const previous = current;
      current = next;
      const keys = new Set([
        previous?.dragValue,
        next?.dragValue,
        previous?.dropTarget?.value,
        next?.dropTarget?.value,
      ]);
      for (const key of keys) {
        if (key === undefined) continue;
        listeners.get(key)?.forEach((notify) => notify());
      }
    },
  };
}

export function useGridListDrag(session: Session) {
  const [store] = useState(() => createDragStore(session));
  useLayoutEffect(() => store.publish(session), [store, session]);
  if (!session) return null;
  return { store, listName: session.listName };
}

export function useRowPreview(
  store: ReturnType<typeof createDragStore> | undefined,
  value: string,
) {
  const subscribe = (notify: () => void) => store?.subscribe(value, notify) ?? (() => {});
  const snapshot = () => {
    const session = store?.session();
    if (session?.dragValue && session.dragValue === value) {
      if (session.hasDropTarget) return "previewing";
      return "dragging";
    }
    if (session?.dropTarget?.value === value) return session;
    return null;
  };
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
