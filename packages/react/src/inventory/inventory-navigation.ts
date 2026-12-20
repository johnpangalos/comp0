import { type InventoryLayout, type InventoryLayoutEntry } from "./inventory-layout.js";

export type InventoryDirection = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

export function isInventoryDirection(key: string): key is InventoryDirection {
  return key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown";
}

function axes(entry: InventoryLayoutEntry, vertical: boolean) {
  if (vertical) {
    return {
      center: entry.row + entry.rowSpan / 2,
      crossStart: entry.column,
      crossEnd: entry.column + entry.columnSpan,
    };
  }
  return {
    center: entry.column + entry.columnSpan / 2,
    crossStart: entry.row,
    crossEnd: entry.row + entry.rowSpan,
  };
}

/**
 * The item visually closest to `currentValue` in the arrow key's direction.
 * Cards that overlap the current card's cross axis win first, then the one
 * most centered on it, then the nearest along the movement axis, then layout order.
 */
export function findInventoryNeighbor(
  layout: InventoryLayout,
  currentValue: string,
  direction: InventoryDirection,
  available: (value: string) => boolean = () => true,
) {
  const current = layout.find((entry) => entry.value === currentValue);
  if (!current) return undefined;
  const vertical = direction === "ArrowUp" || direction === "ArrowDown";
  const forward = direction === "ArrowRight" || direction === "ArrowDown";
  const from = axes(current, vertical);
  const center = (from.crossStart + from.crossEnd) / 2;
  let best: string | undefined;
  let bestGap = Infinity;
  let bestCross = Infinity;
  let bestDistance = Infinity;
  for (const entry of layout) {
    if (entry.value === current.value || !available(entry.value)) continue;
    const to = axes(entry, vertical);
    if (forward && to.center <= from.center) continue;
    if (!forward && to.center >= from.center) continue;
    const gap = Math.max(from.crossStart - to.crossEnd, to.crossStart - from.crossEnd, 0);
    if (gap > bestGap) continue;
    const cross = Math.abs((to.crossStart + to.crossEnd) / 2 - center);
    if (gap === bestGap && cross > bestCross) continue;
    const distance = Math.abs(to.center - from.center);
    // Keep the earlier card when all three distances tie.
    if (gap === bestGap && cross === bestCross && distance >= bestDistance) continue;
    best = entry.value;
    bestGap = gap;
    bestCross = cross;
    bestDistance = distance;
  }
  return best;
}

/**
 * Where Tab goes inside a focused card: through its controls in order, then
 * out of the inventory. Returns the element to focus, "card" to focus the card
 * itself, or undefined to let the browser leave the card.
 */
export function inventoryTabTarget<T>(focusables: readonly T[], current: T, backward: boolean) {
  const index = focusables.indexOf(current);
  if (backward) return focusables[index - 1] ?? "card";
  return focusables[index + 1];
}
