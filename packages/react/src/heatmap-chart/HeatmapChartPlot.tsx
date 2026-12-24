import { Fragment, type ReactNode, type ComponentProps } from "react";
import { ChartAxes, chartPlotBounds } from "../chart/ChartAxes.js";
import { ChartNavigationProvider } from "../chart/chart-navigation.js";
import { ChartValue } from "../chart/ChartValue.js";
import { type HeatmapChartValue, useChartKind } from "../chart/chart-shared.js";

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- The SVG groups a named matrix and individually named interactive cells. */

export type HeatmapChartCellState = {
  value: HeatmapChartValue;
  index: number;
  columnIndex: number;
  rowIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type HeatmapChartCellProps = Omit<
  ComponentProps<"g">,
  "aria-label" | "children" | "role" | "tabIndex"
> & {
  cell: HeatmapChartCellState;
  children: ReactNode;
};

export function HeatmapChartCell({ cell, ref, ...props }: HeatmapChartCellProps) {
  const context = useChartKind("HeatmapChartCell", "HeatmapChart", "heatmap");
  const formattedValue = context.formatY(cell.value.value);
  return (
    <ChartValue
      {...props}
      ref={ref}
      details={{
        kind: "heatmap",
        index: cell.index,
        label: `${context.xLabel}: ${cell.value.x}, ${context.yLabel}: ${cell.value.y}, ${context.valueLabel}: ${formattedValue}`,
        value: cell.value,
        formattedValue,
      }}
      fallbackSlot="heatmap-chart-cell"
      data-value={cell.value.value}
      data-x={cell.value.x}
      data-y={cell.value.y}
    />
  );
}

/**
 * Whether gaps leave a row that shares no column, not even through other rows, with the first one.
 * Up and Down can't reach it, so there Left and Right carry on from one row into the next.
 */
function hasUnreachableRow(cells: readonly HeatmapChartCellState[], rowCount: number) {
  const rows = new Set(cells.slice(0, 1).map((cell) => cell.rowIndex));
  const columns = new Set<number>();
  let reached = -1;
  while (reached < rows.size + columns.size) {
    reached = rows.size + columns.size;
    for (const { columnIndex, rowIndex } of cells) {
      if (rows.has(rowIndex)) columns.add(columnIndex);
      else if (columns.has(columnIndex)) rows.add(rowIndex);
    }
  }
  return rows.size < rowCount;
}

export type HeatmapChartPlotProps = Omit<
  ComponentProps<"svg">,
  "children" | "aria-label" | "role" | "viewBox"
> & {
  "aria-label": string;
  children?: ((cell: HeatmapChartCellState) => ReactNode) | undefined;
};

export function HeatmapChartPlot({ children, ref, ...props }: HeatmapChartPlotProps) {
  const context = useChartKind("HeatmapChartPlot", "HeatmapChart", "heatmap");
  const columns = [...new Set(context.values.map((value) => value.x))];
  const rows = [...new Set(context.values.map((value) => value.y))];
  const columnIndices = new Map(columns.map((label, index) => [label, index]));
  const rowIndices = new Map(rows.map((label, index) => [label, index]));
  const { bottom, left, right, top } = chartPlotBounds;
  const cellWidth = columns.length === 0 ? right - left : (right - left) / columns.length;
  const cellHeight = rows.length === 0 ? bottom - top : (bottom - top) / rows.length;
  const orderedValues = [...context.values].sort((first, second) => {
    const rowDifference = rowIndices.get(first.y)! - rowIndices.get(second.y)!;
    if (rowDifference !== 0) return rowDifference;
    return columnIndices.get(first.x)! - columnIndices.get(second.x)!;
  });
  // A row is contiguous. Link the occupied slots above and below each cell as
  // we visit the rows, so vertical navigation also skips gaps in constant time.
  const above: (number | undefined)[] = [];
  const below: (number | undefined)[] = [];
  const lastInColumn: (number | undefined)[] = [];
  const cells = orderedValues.map((value, index): HeatmapChartCellState => {
    const columnIndex = columnIndices.get(value.x)!;
    const rowIndex = rowIndices.get(value.y)!;
    const previous = lastInColumn[columnIndex];
    above[index] = previous;
    if (previous !== undefined) below[previous] = index;
    lastInColumn[columnIndex] = index;
    return {
      value,
      index,
      columnIndex,
      rowIndex,
      x: left + columnIndex * cellWidth,
      y: top + rowIndex * cellHeight,
      width: cellWidth,
      height: cellHeight,
    };
  });
  const getTargetIndex = (currentIndex: number, key: string) => {
    const current = cells[currentIndex];
    if (!current || !key.startsWith("Arrow")) return undefined;
    if (key === "ArrowUp") return above[currentIndex] ?? currentIndex;
    if (key === "ArrowDown") return below[currentIndex] ?? currentIndex;
    const target = cells[currentIndex + (key === "ArrowLeft" ? -1 : 1)];
    if (!target) return currentIndex;
    if (target.rowIndex === current.rowIndex || hasUnreachableRow(cells, rows.length)) {
      return target.index;
    }
    return currentIndex;
  };
  const xTicks = columns.map((label, index) => ({
    label,
    position: (index + 0.5) / columns.length,
  }));
  const yTicks = rows.map((label, index) => ({
    label,
    position: 1 - (index + 0.5) / rows.length,
  }));

  return (
    <svg data-comp0="heatmap-chart-plot" {...props} ref={ref} viewBox="0 0 120 120" role="group">
      <ChartAxes
        xLabel={context.xLabel}
        xTicks={xTicks}
        yGrid={false}
        yLabel={context.yLabel}
        yTicks={yTicks}
      />
      <ChartNavigationProvider
        count={cells.length}
        getTargetIndex={getTargetIndex}
        orientation="both"
      >
        <g role="presentation" data-comp0="heatmap-chart-cells">
          {cells.map((cell) => {
            const key = `${cell.value.x.length}:${cell.value.x}:${cell.value.y}`;
            if (children) return <Fragment key={key}>{children(cell)}</Fragment>;
            return (
              <Fragment key={key}>
                <g aria-hidden="true" data-comp0="heatmap-chart-cell">
                  <rect
                    x={cell.x}
                    y={cell.y}
                    width={cell.width}
                    height={cell.height}
                    fill="currentColor"
                  />
                </g>
              </Fragment>
            );
          })}
        </g>
      </ChartNavigationProvider>
    </svg>
  );
}
