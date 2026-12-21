import { useCollection, type Collection, type CollectionItem } from "@comp0/core";
import { type ReactNode } from "react";
import { useValueStore, type ValueStore } from "../internal/value-store.js";
import { createRequiredContext } from "../internal/context.js";

type ChartNavigationContextValue = {
  /** The plot's marks in document order; each ChartValue registers itself. */
  collection: Collection<CollectionItem<SVGElement>>;
  getTargetIndex?: ((currentIndex: number, key: string) => number | undefined) | undefined;
  loop: boolean;
  overlayElement: ValueStore<SVGGElement | null>;
  orientation: "horizontal" | "vertical" | "both";
  count: number;
  tabStopIndex: ValueStore<number>;
};

export const [ChartNavigationContext, useChartNavigation] =
  createRequiredContext<ChartNavigationContextValue>("a chart plot");

export type ChartNavigationProviderProps = {
  children: ReactNode;
  count: number;
  getTargetIndex?: ChartNavigationContextValue["getTargetIndex"];
  loop?: boolean | undefined;
  orientation: ChartNavigationContextValue["orientation"];
  paintActiveLast?: boolean | undefined;
};

/** One roving tab stop across a plot's values, plus the overlay that paints the active value last. */
export function ChartNavigationProvider({
  children,
  count,
  getTargetIndex,
  loop = false,
  orientation,
  paintActiveLast = true,
}: ChartNavigationProviderProps) {
  const collection = useCollection<CollectionItem<SVGElement>>();
  const tabStopIndex = useValueStore(0);
  // Keep the overlay element in a store so mounting the overlay never forces a second
  // full-chart commit across all marks; only the one active mark subscribes to it.
  const overlayElement = useValueStore<SVGGElement | null>(null);

  return (
    <ChartNavigationContext
      value={{
        collection,
        getTargetIndex,
        loop,
        overlayElement,
        orientation,
        count,
        tabStopIndex,
      }}
    >
      {children}
      {paintActiveLast && (
        <g
          ref={(node) => overlayElement.set(node)}
          tabIndex={-1}
          aria-hidden="true"
          pointerEvents="none"
          data-comp0="chart-active-value-overlay"
        />
      )}
    </ChartNavigationContext>
  );
}

// Keep the first point on ties, just like a stable sort, without allocating a
// candidate array or measuring the same distance for every comparison.
export function nearestChartPoint<T extends { index: number }>(
  points: readonly T[],
  currentIndex: number,
  key: string,
  x: (point: T) => number,
  y: (point: T) => number,
) {
  const current = points[currentIndex];
  if (!current || !key.startsWith("Arrow")) return undefined;
  const left = x(current);
  const top = y(current);
  let closest = currentIndex;
  let distance = Infinity;
  for (const candidate of points) {
    const dx = x(candidate) - left;
    const dy = y(candidate) - top;
    if (key === "ArrowLeft" && dx >= 0) continue;
    if (key === "ArrowRight" && dx <= 0) continue;
    if (key === "ArrowUp" && dy >= 0) continue;
    if (key === "ArrowDown" && dy <= 0) continue;
    const next = Math.hypot(dx, dy);
    if (next >= distance) continue;
    closest = candidate.index;
    distance = next;
  }
  return closest;
}
