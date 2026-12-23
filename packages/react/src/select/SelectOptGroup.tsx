import { type ComponentProps } from "react";
import { useIsCollectionPass } from "../internal/collection-pass.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type SelectOptGroupProps = Omit<ComponentProps<"div">, "role"> &
  AsProp & {
    /** Native optgroup-style name announced before its options. */
    label: string;
  };

export function SelectOptGroup({
  as,
  "aria-label": ariaLabel,
  label,
  ...props
}: SelectOptGroupProps) {
  // A collection pass only needs the options inside the group.
  const collecting = useIsCollectionPass();
  if (collecting) return props.children;
  const Part = partElement(as, "div");
  return (
    <Part data-comp0="select-opt-group" {...props} role="group" aria-label={ariaLabel ?? label} />
  );
}
