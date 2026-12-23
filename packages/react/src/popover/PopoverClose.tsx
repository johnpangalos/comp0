import { type MouseEvent, type ElementType } from "react";
import { disabledProps } from "../internal/disabled.js";
import { useRequiredPopoverContext } from "../internal/overlay/context.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";

export type PopoverCloseProps<TElement extends ElementType = "button"> = ButtonPartProps<TElement>;

/** Closes the Popover it is in; focus returns to where it was before opening. */
export function PopoverClose<TElement extends ElementType = "button">({
  as,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: PopoverCloseProps<TElement>) {
  const context = useRequiredPopoverContext("PopoverClose");
  const isNativeButton = as === undefined || as === "button";
  const disabledAttributes = disabledProps<HTMLButtonElement>(disabled, {
    native: isNativeButton,
    onKeyDown,
    onClick(event: MouseEvent<HTMLButtonElement>) {
      onClick?.(event);
      if (!event.defaultPrevented) context.requestClose();
    },
  });
  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="popover-close"
      {...props}
      type={isNativeButton ? (props.type ?? "button") : props.type}
      {...disabledAttributes}
    />
  );
}
