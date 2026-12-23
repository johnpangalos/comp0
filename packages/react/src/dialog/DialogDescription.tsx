import { type ComponentProps } from "react";
import { useNamePart } from "../internal/overlay/surface-name.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type DialogDescriptionProps = ComponentProps<"p"> & AsProp;

/** Text announced with the name when its DialogContent opens. */
export function DialogDescription({ as, id: idProp, ...props }: DialogDescriptionProps) {
  const id = useNamePart("DialogDescription", "description", idProp);
  const Part = partElement(as, "p");
  return <Part data-comp0="dialog-description" {...props} id={id} />;
}
