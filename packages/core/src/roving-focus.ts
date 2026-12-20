/** The arrow-key directions supported by a roving-focus collection. */
export type RovingFocusOrientation = "horizontal" | "vertical" | "both";

/** The identity and enabled state needed for roving focus navigation. */
export type RovingFocusItem = {
  key: string;
  disabled?: boolean | undefined;
};

function isForwardKey(key: string, orientation: RovingFocusOrientation, dir: "ltr" | "rtl") {
  if (orientation !== "vertical" && key === "ArrowRight") return dir === "ltr";
  if (orientation !== "vertical" && key === "ArrowLeft") return dir === "rtl";
  if (orientation !== "horizontal" && key === "ArrowDown") return true;
  return false;
}

function isBackwardKey(key: string, orientation: RovingFocusOrientation, dir: "ltr" | "rtl") {
  if (orientation !== "vertical" && key === "ArrowLeft") return dir === "ltr";
  if (orientation !== "vertical" && key === "ArrowRight") return dir === "rtl";
  if (orientation !== "horizontal" && key === "ArrowUp") return true;
  return false;
}

/** Resolves the next enabled item for an APG-style roving-focus key press. */
export function getRovingFocusTarget<T extends RovingFocusItem>(
  items: readonly T[],
  currentKey: string | undefined,
  key: string,
  options: {
    orientation?: RovingFocusOrientation | undefined;
    dir?: "ltr" | "rtl" | undefined;
    loop?: boolean | undefined;
    /** Test visibility on demand when it depends on an item’s DOM ancestors. */
    isVisible?: ((item: T) => boolean) | undefined;
  } = {},
) {
  const orientation = options.orientation ?? "both";
  const dir = options.dir ?? "ltr";
  let step = 0;
  if (key === "Home" || isForwardKey(key, orientation, dir)) step = 1;
  else if (key === "End" || isBackwardKey(key, orientation, dir)) step = -1;
  if (!step) return undefined;

  const enabled = (item: T) => !item.disabled && (!options.isVisible || options.isVisible(item));
  const edge = step > 0 ? 0 : items.length - 1;
  const scan = (start: number) => {
    for (let i = start; i >= 0 && i < items.length; i += step) {
      const item = items[i]!;
      if (enabled(item)) return item.key;
    }
  };
  if (key === "Home" || key === "End" || currentKey === undefined) return scan(edge);
  const index = items.findIndex((item) => item.key === currentKey && enabled(item));
  if (index < 0) return scan(edge);
  const next = scan(index + step);
  if (next !== undefined) return next;
  if (options.loop) return scan(edge);
  return currentKey;
}
