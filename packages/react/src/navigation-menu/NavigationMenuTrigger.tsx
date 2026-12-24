import { Fragment, type PointerEvent, type ElementType } from "react";
import { composeRefs } from "@comp0/core";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";
import {
  isDirectPointer,
  useNavigationMenuContext,
  useNavigationMenuItemContext,
} from "./navigation-menu-shared.js";

export type NavigationMenuTriggerProps<TElement extends ElementType = "button"> =
  ButtonPartProps<TElement>;

export function NavigationMenuTrigger<TElement extends ElementType = "button">({
  as,
  onPointerEnter,
  onPointerLeave,
  ref,
  ...props
}: NavigationMenuTriggerProps<TElement>) {
  const menu = useNavigationMenuContext("NavigationMenuTrigger");
  const item = useNavigationMenuItemContext("NavigationMenuTrigger");
  const { open } = item;
  const isNativeButton = as === undefined || as === "button";
  const triggerRef = (element: HTMLButtonElement | null) => {
    menu.stops.register({
      key: item.triggerId,
      id: item.triggerId,
      textValue: element?.textContent?.trim() || item.value,
      element,
      kind: "trigger",
      panel: undefined,
      value: item.value,
    });
    composeRefs(ref)(element);
  };
  const trigger = useDisclosureTrigger({
    as,
    open,
    onOpenChange(next) {
      if (next) menu.open(item.value);
      else menu.close();
    },
    id: item.triggerId,
    controls: item.panelId,
    props,
  });

  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="navigation-menu-trigger"
      {...props}
      ref={triggerRef}
      // Focus must reach non-native triggers or keyboard users cannot toggle
      // the panel. Fragment triggers keep their own element's focusability.
      tabIndex={
        isNativeButton || (as as ElementType | undefined) === Fragment
          ? props.tabIndex
          : (props.tabIndex ?? 0)
      }
      {...trigger}
      onPointerEnter={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerEnter?.(event);
        if (event.defaultPrevented || open || isDirectPointer(event)) return;
        menu.scheduleOpen(item.value, event.currentTarget);
      }}
      onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerLeave?.(event);
        if (!event.defaultPrevented) menu.cancelOpen();
      }}
    />
  );
}
