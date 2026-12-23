import { useStoreSelector } from "../internal/value-store.js";
import { use, useId, type ComponentProps, type FocusEvent } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { TreeGridRowContext, useTreeGridContext } from "./tree-grid-shared.js";

export type TreeGridCellProps = ComponentProps<"td"> & AsProp;

export function TreeGridCell({ as, onFocus, ref, ...props }: TreeGridCellProps) {
  const treeGrid = useTreeGridContext("TreeGridCell");
  const row = use(TreeGridRowContext);
  const generatedId = useId().replace(/:/g, "");
  const key = `tree-grid-cell-${generatedId}`;
  const { cells, cellKeys } = treeGrid;
  const rowValue = row.value;
  const register = (element: HTMLTableCellElement | null) => {
    if (!rowValue || !element) return;
    cellKeys.set(element, key);
    cells.register({ key, textValue: "", element, rowValue });
    return () => {
      cellKeys.delete(element);
      cells.unregister(key, element);
    };
  };
  const composedRef = useComposedRefs(register, ref);

  const active = useStoreSelector(treeGrid.activeKey, (activeKey) => activeKey === key);
  let tabIndex: number | undefined;
  if (row.value && !row.disabled) tabIndex = active ? 0 : -1;

  const Part = partElement(as, "td");
  return (
    <Part
      data-comp0="tree-grid-cell"
      {...props}
      ref={composedRef}
      role="gridcell"
      tabIndex={tabIndex}
      onFocus={(event: FocusEvent<HTMLTableCellElement>) => {
        onFocus?.(event);
        if (
          !event.defaultPrevented &&
          row.value &&
          !row.disabled &&
          event.target === event.currentTarget
        ) {
          treeGrid.setActiveKey(key);
        }
      }}
    />
  );
}
