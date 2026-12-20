import { type ComponentProps } from "react";
import { useWarnOnce } from "../internal/dev.js";
import { type AsProp } from "../internal/polymorphic.js";
import { stackedChartContext } from "../chart/chart-context.js";
import { ChartFigure, useChartData } from "../chart/chart-root.js";
import { type StackedChartValue } from "../chart/chart-shared.js";

export type StackedBarChartProps = ComponentProps<"figure"> &
  AsProp & {
    values: readonly StackedChartValue[];
    categoryLabel: string;
    valueLabel: string;
    formatValue?: ((value: number) => string) | undefined;
  };

export function StackedBarChart({
  values: inputValues,
  categoryLabel,
  valueLabel,
  formatValue,
  ref,
  ...props
}: StackedBarChartProps) {
  const values = useChartData(inputValues);
  const warn = useWarnOnce();
  const context = stackedChartContext(
    warn,
    "StackedBarChart",
    "stacked-bar",
    values,
    categoryLabel,
    valueLabel,
    formatValue,
  );
  return <ChartFigure {...props} ref={ref} context={context} />;
}
