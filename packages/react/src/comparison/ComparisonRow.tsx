import { useState, type ComponentProps } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { ComparisonRowContext, useOptionalComparisonContext } from "./comparison-shared.js";

function rowDiffers(row: HTMLElement) {
  let first: string | undefined;
  const cells = row.querySelectorAll("[data-comp0='comparison-value']");
  for (let i = 0; i < cells.length; i += 1) {
    const text = cells[i]!.textContent?.trim() ?? "";
    if (first === undefined) first = text;
    else if (text !== first) return true;
  }
  return false;
}

export type ComparisonRowProps = ComponentProps<"tr"> & AsProp;

/**
 * One row of the table: the option headers in the header, or a feature and its
 * values in the body. A row whose values are not all the same carries
 * data-differs, which its values share, so consumers can highlight what sets
 * the options apart.
 */
export function ComparisonRow({ as, ref, ...props }: ComparisonRowProps) {
  const comparison = useOptionalComparisonContext();
  const [differs, setDiffers] = useState(false);

  // The cells are in place when the ref attaches, so the first comparison needs no extra commit.
  const watch = (element: HTMLElement | null) => {
    if (!element) return;
    const sync = () => {
      setDiffers(rowDiffers(element));
    };
    sync();
    if (comparison) return comparison.watchRow(element, sync);
    const observer = new MutationObserver(sync);
    observer.observe(element, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  };

  const rowRef = useComposedRefs<HTMLTableRowElement>(ref, watch);
  const Part = partElement(as, "tr");
  return (
    <ComparisonRowContext value={{ differs }}>
      <Part data-comp0="comparison-row" {...props} ref={rowRef} data-differs={dataAttr(differs)} />
    </ComparisonRowContext>
  );
}
