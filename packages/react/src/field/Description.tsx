import { type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { fieldFeedbackPart, useFieldContext, useRegisteredFeedback } from "./field-shared.js";

export type DescriptionProps = ComponentProps<"div"> & AsProp;

export function Description({ as, id, ...props }: DescriptionProps) {
  const field = useFieldContext();
  useRegisteredFeedback(field, "description");
  const Part = partElement(as, "div");
  return <Part data-comp0="description" {...props} id={id ?? field?.descriptionId} />;
}

Object.assign(Description, { [fieldFeedbackPart]: "description" as const });
