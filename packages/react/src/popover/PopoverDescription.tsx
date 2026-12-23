import { type ComponentProps } from "react";
import { useNamePart } from "../internal/overlay/surface-name.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type PopoverDescriptionProps = ComponentProps<"p"> & AsProp;

/** Text announced with the name when its PopoverContent opens. */
export function PopoverDescription({ as, id: idProp, ...props }: PopoverDescriptionProps) {
  const id = useNamePart("PopoverDescription", "description", idProp);
  const Part = partElement(as, "p");
  return <Part data-comp0="popover-description" {...props} id={id} />;
}
