import { type ComponentProps } from "react";
import { useIsCollectionPass } from "../internal/collection-pass.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type ComboboxOptGroupProps = Omit<ComponentProps<"div">, "role"> &
  AsProp & {
    /** Native optgroup-style name announced before its options. */
    label: string;
  };

export function ComboboxOptGroup({
  as,
  "aria-label": ariaLabel,
  label,
  ...props
}: ComboboxOptGroupProps) {
  // A collection pass only needs the options inside the group.
  const collecting = useIsCollectionPass();
  if (collecting) return props.children;
  const Part = partElement(as, "div");
  return (
    <Part data-comp0="combobox-opt-group" {...props} role="group" aria-label={ariaLabel ?? label} />
  );
}
