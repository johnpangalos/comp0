import { type MouseEvent, type ElementType } from "react";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";
import { useToastContext, useToastItemContext } from "./toast-shared.js";

export type ToastCloseProps<TElement extends ElementType = "button"> = ButtonPartProps<TElement>;

export function ToastClose<TElement extends ElementType = "button">({
  as,
  onClick,
  ...props
}: ToastCloseProps<TElement>) {
  const context = useToastContext("ToastClose");
  const item = useToastItemContext("ToastClose");
  const isNativeButton = as === undefined || as === "button";

  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="toast-close"
      {...props}
      type={isNativeButton ? (props.type ?? "button") : undefined}
      aria-label={props["aria-label"] ?? "Dismiss notification"}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        context.dismiss(item.toast.id);
      }}
    />
  );
}
