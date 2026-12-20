import { type ComponentProps } from "react";
import { useWarnOnce } from "../internal/dev.js";
import { type AsProp } from "../internal/polymorphic.js";
import { dumbbellChartContext } from "../chart/chart-context.js";
import { ChartFigure, useChartData } from "../chart/chart-root.js";
import { type DumbbellChartValue } from "../chart/chart-shared.js";

export type DumbbellChartProps = ComponentProps<"figure"> &
  AsProp & {
    values: readonly DumbbellChartValue[];
    categoryLabel: string;
    valueLabel: string;
    startLabel?: string | undefined;
    endLabel?: string | undefined;
    formatValue?: ((value: number) => string) | undefined;
  };

export function DumbbellChart({
  values: inputValues,
  categoryLabel,
  valueLabel,
  startLabel = "Start",
  endLabel = "End",
  formatValue,
  ref,
  ...props
}: DumbbellChartProps) {
  const values = useChartData(inputValues);
  const warn = useWarnOnce();
  const context = dumbbellChartContext(
    warn,
    values,
    categoryLabel,
    valueLabel,
    startLabel,
    endLabel,
    formatValue,
  );
  return <ChartFigure {...props} ref={ref} context={context} />;
}
