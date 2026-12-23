import { type ElementType } from "react";
import { useComposedRefs } from "@comp0/core";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { triggerAnchorStyle, useRequiredPopoverContext } from "../internal/overlay/index.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";

export type PopoverTriggerProps<TElement extends ElementType = "button"> =
  ButtonPartProps<TElement>;

export function PopoverTrigger<TElement extends ElementType = "button">({
  as,
  ref,
  style,
  ...props
}: PopoverTriggerProps<TElement>) {
  const popover = useRequiredPopoverContext("PopoverTrigger");
  const triggerRef = useComposedRefs(ref, popover.setTriggerElement);
  const trigger = useDisclosureTrigger({
    as,
    open: popover.open,
    onOpenChange: popover.setOpen,
    id: popover.triggerId,
    controls: popover.contentId,
    haspopup: "dialog",
    props,
  });

  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="popover-trigger"
      {...props}
      ref={triggerRef}
      style={triggerAnchorStyle(popover.triggerId, style)}
      {...trigger}
    />
  );
}
