import { type ComponentProps } from "react";
import { useNamePart } from "../internal/overlay/surface-name.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type DrawerDescriptionProps = ComponentProps<"p"> & AsProp;

/** Text announced with the name when its DrawerContent opens. */
export function DrawerDescription({ as, id: idProp, ...props }: DrawerDescriptionProps) {
  const id = useNamePart("DrawerDescription", "description", idProp);
  const Part = partElement(as, "p");
  return <Part data-comp0="drawer-description" {...props} id={id} />;
}
