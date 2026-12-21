import { createRequiredContext } from "../internal/context.js";
import { type ValueStore } from "../internal/value-store.js";

export type HistogramBinOptions = {
  binCount: number | undefined;
  xMin: number | undefined;
  xMax: number | undefined;
};

/**
 * What the default ChartTable cannot read from the chart's data: the text of the
 * ChartTitle and, for histograms, how the plot grouped observations into bins.
 * ChartTitle and HistogramChartPlot register these into fine-grained stores after
 * mount so server and first client renders agree without re-rendering ChartFigure
 * or the plot.
 */
export type ChartMetaContextValue = {
  title: ValueStore<string | null>;
  histogramBins: ValueStore<HistogramBinOptions | null>;
};

export const [ChartMetaContext, useChartMeta] =
  createRequiredContext<ChartMetaContextValue>("a chart root");
