import { type MouseEvent, type ElementType } from "react";
import { disabledProps } from "../internal/disabled.js";
import { useRequiredDialogContext } from "../internal/overlay/context.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";

export type DialogCloseProps<TElement extends ElementType = "button"> = ButtonPartProps<TElement>;

/** Closes the Dialog it is in; focus returns to where it was before opening. */
export function DialogClose<TElement extends ElementType = "button">({
  as,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: DialogCloseProps<TElement>) {
  const context = useRequiredDialogContext("DialogClose");
  const isNativeButton = as === undefined || as === "button";
  const disabledAttributes = disabledProps<HTMLButtonElement>(disabled, {
    native: isNativeButton,
    onKeyDown,
    onClick(event: MouseEvent<HTMLButtonElement>) {
      onClick?.(event);
      if (!event.defaultPrevented) context.setOpen(false);
    },
  });
  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="dialog-close"
      {...props}
      type={isNativeButton ? (props.type ?? "button") : props.type}
      {...disabledAttributes}
    />
  );
}
