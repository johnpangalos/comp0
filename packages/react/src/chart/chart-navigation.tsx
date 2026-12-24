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

/**
 * Left and Right step through every point in horizontal order, so none is out of the keys' reach
 * and each step can be undone. Up and Down move to the nearest point above or below.
 */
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
  // Points that share an x (and y) keep a fixed order, so each has its own place in the sequence.
  const compare = (a: T, b: T) => x(a) - x(b) || y(a) - y(b) || a.index - b.index;
  let closest: T | undefined;
  let distance = Infinity;
  for (const candidate of points) {
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const sign = key === "ArrowRight" ? 1 : -1;
      if (compare(candidate, current) * sign <= 0) continue;
      if (!closest || compare(candidate, closest) * sign < 0) closest = candidate;
      continue;
    }
    const dy = y(candidate) - top;
    if (key === "ArrowUp" && dy >= 0) continue;
    if (key === "ArrowDown" && dy <= 0) continue;
    const next = Math.hypot(x(candidate) - left, dy);
    if (next >= distance) continue;
    closest = candidate;
    distance = next;
  }
  return closest?.index ?? currentIndex;
}
