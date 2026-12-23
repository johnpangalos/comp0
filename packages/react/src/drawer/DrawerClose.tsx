import { type MouseEvent, type ElementType } from "react";
import { disabledProps } from "../internal/disabled.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";
import { useDrawerContext } from "./drawer-shared.js";

export type DrawerCloseProps<TElement extends ElementType = "button"> = ButtonPartProps<TElement>;

/** Closes the Drawer it is in; focus returns to where it was before opening. */
export function DrawerClose<TElement extends ElementType = "button">({
  as,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: DrawerCloseProps<TElement>) {
  const context = useDrawerContext("DrawerClose");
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
      data-comp0="drawer-close"
      {...props}
      type={isNativeButton ? (props.type ?? "button") : props.type}
      {...disabledAttributes}
    />
  );
}
