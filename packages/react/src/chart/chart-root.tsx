import { useState, type ComponentProps } from "react";
import { sameOrder } from "../internal/same-order.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useValueStore } from "../internal/value-store.js";
import { ChartInteractionProvider } from "./chart-interaction-context.js";
import { ChartMetaContext, type HistogramBinOptions } from "./chart-meta.js";
import { ChartContext, type ChartContextValue } from "./chart-shared.js";

// Retain the immutable series across shallow copies so the compiler can reuse
// validation, geometry and table calculations. Labels, formatters and the busy
// region still participate in the chart root's normal dependencies.
export function useChartData<T>(input: readonly T[]) {
  const [previous, setPrevious] = useState(input);
  if (sameOrder(previous, input)) return previous;
  setPrevious(input);
  return input;
}

export type ChartFigureProps = ComponentProps<"figure"> &
  AsProp & {
    context: ChartContextValue;
  };

/** The figure every chart root renders: shares the chart data, interaction state, and table hints. */
export function ChartFigure({ as, context, ...props }: ChartFigureProps) {
  const title = useValueStore<string | null>(null);
  const histogramBins = useValueStore<HistogramBinOptions | null>(null);
  const Part = partElement(as, "figure");
  return (
    <ChartInteractionProvider>
      <ChartContext value={context}>
        <ChartMetaContext value={{ title, histogramBins }}>
          <Part data-comp0="chart" {...props} />
        </ChartMetaContext>
      </ChartContext>
    </ChartInteractionProvider>
  );
}
