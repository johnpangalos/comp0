import { useEffect, useEffectEvent } from "react";

/**
 * While a click-to-place move waits for its place, Escape or a click outside the lists calls it
 * off, and so does its row when it is removed or disabled.
 */
export function useGridListPlacing(options: {
  placing: boolean;
  movable: () => boolean;
  lists: () => readonly (HTMLElement | null)[];
  cancel: () => void;
}) {
  const { placing, movable, lists, cancel } = options;
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // The list itself handles, and prevents, an Escape pressed inside it.
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    cancel();
  });
  const onClick = useEffectEvent((event: MouseEvent) => {
    const path = event.composedPath();
    if (!lists().some((list) => list && path.includes(list))) cancel();
  });
  const cancelUnmovable = useEffectEvent(() => {
    if (placing && !movable()) cancel();
  });
  // The rows report themselves without a dependency to watch.
  useEffect(() => cancelUnmovable());
  const ownerDocumentOfLists = useEffectEvent(() => lists().find(Boolean)?.ownerDocument);
  useEffect(() => {
    if (!placing) return;
    const ownerDocument = ownerDocumentOfLists();
    ownerDocument?.addEventListener("keydown", onKeyDown);
    ownerDocument?.addEventListener("click", onClick);
    return () => {
      ownerDocument?.removeEventListener("keydown", onKeyDown);
      ownerDocument?.removeEventListener("click", onClick);
    };
  }, [placing]);
}
