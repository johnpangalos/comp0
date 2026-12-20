import { type ComponentProps } from "react";
import { useWarnOnce } from "../internal/dev.js";
import { type AsProp } from "../internal/polymorphic.js";
import { stackedChartContext } from "../chart/chart-context.js";
import { ChartFigure, useChartData } from "../chart/chart-root.js";
import { type StackedChartValue } from "../chart/chart-shared.js";

export type StackedColumnChartProps = ComponentProps<"figure"> &
  AsProp & {
    values: readonly StackedChartValue[];
    categoryLabel: string;
    valueLabel: string;
    formatValue?: ((value: number) => string) | undefined;
  };

export function StackedColumnChart({
  values: inputValues,
  categoryLabel,
  valueLabel,
  formatValue,
  ref,
  ...props
}: StackedColumnChartProps) {
  const values = useChartData(inputValues);
  const warn = useWarnOnce();
  const context = stackedChartContext(
    warn,
    "StackedColumnChart",
    "stacked-column",
    values,
    categoryLabel,
    valueLabel,
    formatValue,
  );
  return <ChartFigure {...props} ref={ref} context={context} />;
}
