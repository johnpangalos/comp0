import { type ComponentProps } from "react";
import { useNamePart } from "../internal/overlay/surface-name.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type DialogTitleProps = ComponentProps<"h2"> & AsProp;

/** The heading that names its DialogContent. */
export function DialogTitle({ as, id: idProp, ...props }: DialogTitleProps) {
  const id = useNamePart("DialogTitle", "title", idProp);
  const Part = partElement(as, "h2");
  return <Part data-comp0="dialog-title" {...props} id={id} />;
}
