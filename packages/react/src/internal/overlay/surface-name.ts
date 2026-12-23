import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { createRequiredContext } from "../context.js";
import { useWarnOnce } from "../dev.js";

type NamePart = "title" | "description";

function createSurfaceNameStore() {
  const ids: Record<NamePart, string | undefined> = { title: undefined, description: undefined };
  const listeners = new Set<() => void>();
  const set = (part: NamePart, id: string | undefined) => {
    if (ids[part] === id) return;
    ids[part] = id;
    for (const listener of listeners) listener();
  };
  return {
    get: (part: NamePart) => ids[part],
    register(part: NamePart, id: string) {
      set(part, id);
      return () => {
        // A replacement may already have registered.
        if (ids[part] === id) set(part, undefined);
      };
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

type SurfaceNameValue = {
  contentId: string;
  register: ReturnType<typeof createSurfaceNameStore>["register"];
};

/** The dialog-like surface that a title or description part names. */
export const [SurfaceNameContext, useSurfaceNameContext] = createRequiredContext<SurfaceNameValue>(
  "DialogContent, DrawerContent or PopoverContent",
);

/**
 * For a dialog-like surface: the ARIA references to the title and description parts rendered in
 * it, however deeply a consumer's components wrap them. The consumer's own attributes win.
 */
export function useSurfaceName(
  contentId: string,
  props: {
    "aria-label"?: string | undefined;
    "aria-labelledby"?: string | undefined;
    "aria-describedby"?: string | undefined;
  },
) {
  const [store] = useState(createSurfaceNameStore);
  const none = () => undefined;
  const title = useSyncExternalStore(store.subscribe, () => store.get("title"), none);
  const description = useSyncExternalStore(store.subscribe, () => store.get("description"), none);
  let labelledBy = props["aria-labelledby"];
  if (labelledBy === undefined && props["aria-label"] === undefined) labelledBy = title;
  return {
    context: { contentId, register: store.register },
    labelled: props["aria-labelledby"] !== undefined || props["aria-label"] !== undefined,
    store,
    attributes: {
      "aria-labelledby": labelledBy,
      "aria-describedby": props["aria-describedby"] ?? description,
    },
  };
}

/** Reports a modal that opened without an accessible name. */
export function useUnnamedWarning(
  part: string,
  titlePart: string,
  open: boolean,
  { labelled, store }: Pick<ReturnType<typeof useSurfaceName>, "labelled" | "store">,
) {
  const warn = useWarnOnce();
  useEffect(() => {
    // Read the store itself: a title that mounted in this commit has registered by now, but the
    // render that will show its id has not happened yet.
    if (!open || labelled || store.get("title")) return;
    warn(
      `${part}:unnamed`,
      `${part} opened without an accessible name. Render a ${titlePart} inside it, or pass aria-label or aria-labelledby.`,
    );
  }, [labelled, open, part, store, titlePart, warn]);
}

/** For a title or description part: its id, registered with the surface while mounted. */
export function useNamePart(partName: string, part: NamePart, idProp: string | undefined) {
  const surface = useSurfaceNameContext(partName);
  const id = idProp ?? `${surface.contentId}-${part}`;
  const { register } = surface;
  useLayoutEffect(() => register(part, id), [id, part, register]);
  return id;
}
