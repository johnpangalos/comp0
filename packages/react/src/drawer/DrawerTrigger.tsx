import { type ElementType } from "react";
import { useComposedRefs } from "@comp0/core";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";
import { useDrawerContext } from "./drawer-shared.js";

export type DrawerTriggerProps<TElement extends ElementType = "button"> = ButtonPartProps<TElement>;

export function DrawerTrigger<TElement extends ElementType = "button">({
  as,
  ref,
  ...props
}: DrawerTriggerProps<TElement>) {
  const drawer = useDrawerContext("DrawerTrigger");
  const triggerRef = useComposedRefs(ref, drawer.setTriggerElement);
  const trigger = useDisclosureTrigger({
    as,
    open: drawer.open,
    onOpenChange: drawer.setOpen,
    id: drawer.triggerId,
    controls: drawer.contentId,
    haspopup: "dialog",
    props,
  });

  const Part = partElement(as, "button");
  return <Part data-comp0="drawer-trigger" {...props} ref={triggerRef} {...trigger} />;
}
