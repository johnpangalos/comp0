import { type ComponentProps } from "react";
import { useNamePart } from "../internal/overlay/surface-name.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type PopoverTitleProps = ComponentProps<"h2"> & AsProp;

/** The heading that names its PopoverContent. */
export function PopoverTitle({ as, id: idProp, ...props }: PopoverTitleProps) {
  const id = useNamePart("PopoverTitle", "title", idProp);
  const Part = partElement(as, "h2");
  return <Part data-comp0="popover-title" {...props} id={id} />;
}
