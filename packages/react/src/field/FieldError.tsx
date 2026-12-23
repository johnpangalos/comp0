import { type ComponentProps, type ReactNode } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { fieldFeedbackPart, useFieldContext, useRegisteredFeedback } from "./field-shared.js";

export type FieldErrorProps = Omit<ComponentProps<"div">, "children"> &
  AsProp & {
    forceMount?: boolean | undefined;
    /** The message; defaults to the browser's own in a field with `validate="native"`. */
    children?: ReactNode | undefined;
  };

export function FieldError({ as, id, forceMount, children, ...props }: FieldErrorProps) {
  const field = useFieldContext();
  const mounted = Boolean(forceMount || field?.invalid);
  useRegisteredFeedback(field, "error", mounted);
  if (!mounted) return null;
  const Part = partElement(as, "div");
  return (
    <Part data-comp0="field-error" {...props} id={id ?? field?.errorId} role="alert">
      {children ?? field?.validationMessage}
    </Part>
  );
}

Object.assign(FieldError, { [fieldFeedbackPart]: "error" as const });
