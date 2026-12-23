import { type ComponentProps } from "react";
import { useNamePart } from "../internal/overlay/surface-name.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type DrawerTitleProps = ComponentProps<"h2"> & AsProp;

/** The heading that names its DrawerContent. */
export function DrawerTitle({ as, id: idProp, ...props }: DrawerTitleProps) {
  const id = useNamePart("DrawerTitle", "title", idProp);
  const Part = partElement(as, "h2");
  return <Part data-comp0="drawer-title" {...props} id={id} />;
}
