import { useCollection, type Collection, type CollectionItem } from "@comp0/core";
import { useState, type ReactNode } from "react";
import { useValueStore, type ValueStore } from "../internal/value-store.js";
import { createRequiredContext } from "../internal/context.js";

type ChartNavigationContextValue = {
  /** The plot's marks in document order; each ChartValue registers itself. */
  collection: Collection<CollectionItem<SVGElement>>;
  getTargetIndex?: ((currentIndex: number, key: string) => number | undefined) | undefined;
  loop: boolean;
  overlayElement: SVGGElement | null;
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
  const [overlayElement, setOverlayElement] = useState<SVGGElement | null>(null);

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
          ref={setOverlayElement}
          tabIndex={-1}
          aria-hidden="true"
          pointerEvents="none"
          data-comp0="chart-active-value-overlay"
        />
      )}
    </ChartNavigationContext>
  );
}
