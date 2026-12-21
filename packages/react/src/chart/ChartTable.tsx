import { memo, type ComponentProps } from "react";
import { sameOrder } from "../internal/same-order.js";
import { useWarnOnce } from "../internal/dev.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  useOptionalStoreSelector,
  useStoreSelector,
  type ValueStore,
} from "../internal/value-store.js";
import { useChartMeta } from "./chart-meta.js";
import { useChartContext } from "./chart-shared.js";
import { chartTableModel, type ChartTableRow } from "./chart-table-model.js";

function ChartTableCaption({
  title,
  fallback,
}: {
  title: ValueStore<string | null>;
  fallback: string;
}) {
  const registered = useStoreSelector(title, (value) => value);
  return <caption data-comp0="chart-table-caption">{registered ?? fallback}</caption>;
}

export type ChartTableProps = ComponentProps<"table"> & AsProp;

/**
 * The chart's data as a native table. Without children it renders a complete table
 * from the chart's own data and formatters: a caption (the ChartTitle text, else the
 * axis labels), a header row, and one row per value. Pass children to supply your own.
 */
export function ChartTable({ as, children, ...props }: ChartTableProps) {
  const context = useChartContext("ChartTable");
  const meta = useChartMeta("ChartTable");
  const histogramBins = useOptionalStoreSelector(
    children === undefined && context.kind === "histogram" ? meta.histogramBins : undefined,
    (bins) => bins ?? null,
  );
  const warn = useWarnOnce();
  let content = children;
  if (children === undefined) {
    const model = chartTableModel(warn, context, histogramBins);
    content = (
      <>
        <ChartTableCaption title={meta.title} fallback={model.caption} />
        <thead data-comp0="chart-table-head">
          <tr>
            {model.columns.map((column, index) => (
              <th key={`${column}-${index}`} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody data-comp0="chart-table-body">
          {model.rows.map((row) => (
            <DataRow key={row.key} row={row} />
          ))}
        </tbody>
      </>
    );
  }
  const Part = partElement(as, "table");
  return (
    <Part data-comp0="chart-table" {...props}>
      {content}
    </Part>
  );
}

// Each edit rebuilds the table model. Only rows with changed formatted text
// need to render their cells again (PERFORMANCE.md).
const DataRow = memo(
  function DataRow({ row }: { row: ChartTableRow }) {
    return (
      <tr>
        <th scope="row">{row.header}</th>
        {row.cells.map((cell, index) => (
          <td key={index}>{cell}</td>
        ))}
      </tr>
    );
  },
  (a, b) => a.row.header === b.row.header && sameOrder(a.row.cells, b.row.cells),
);
