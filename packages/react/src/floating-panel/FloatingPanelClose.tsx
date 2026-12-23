import { type MouseEvent, type ElementType } from "react";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";
import { useFloatingPanelContext } from "./floating-panel-shared.js";

export type FloatingPanelCloseProps<TElement extends ElementType = "button"> =
  ButtonPartProps<TElement>;

export function FloatingPanelClose<TElement extends ElementType = "button">({
  as,
  onClick,
  ...props
}: FloatingPanelCloseProps<TElement>) {
  const panel = useFloatingPanelContext("FloatingPanelClose");
  const isNativeButton = as === undefined || as === "button";
  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="floating-panel-close"
      {...props}
      type={isNativeButton ? (props.type ?? "button") : undefined}
      aria-label={props["aria-label"] ?? "Close panel"}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) panel.requestClose();
      }}
    />
  );
}
