import { useEffect, useRef, type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useChartMeta } from "./chart-meta.js";

export type ChartTitleProps = ComponentProps<"figcaption"> & AsProp;

export function ChartTitle({ as, ref, ...props }: ChartTitleProps) {
  const { title } = useChartMeta("ChartTitle");
  const titleRef = useRef<HTMLElement | null>(null);
  const composedRef = useComposedRefs(titleRef, ref);
  // Re-reads the rendered text after every commit so the default ChartTable caption follows it.
  useEffect(() => {
    title.set(titleRef.current?.textContent?.trim() || null);
  });
  useEffect(() => () => title.set(null), [title]);
  const Part = partElement(as, "figcaption");
  return <Part data-comp0="chart-title" {...props} ref={composedRef} />;
}
