import { type ElementType } from "react";
import { useComposedRefs } from "@comp0/core";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { useRequiredDialogContext } from "../internal/overlay/context.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";

export type DialogTriggerProps<TElement extends ElementType = "button"> = ButtonPartProps<TElement>;

export function DialogTrigger<TElement extends ElementType = "button">({
  as,
  ref,
  ...props
}: DialogTriggerProps<TElement>) {
  const dialog = useRequiredDialogContext("DialogTrigger");
  const triggerRef = useComposedRefs(ref, dialog.setTriggerElement);
  const trigger = useDisclosureTrigger({
    as,
    open: dialog.open,
    onOpenChange: dialog.setOpen,
    id: dialog.triggerId,
    controls: dialog.contentId,
    haspopup: "dialog",
    props,
  });

  const Part = partElement(as, "button");
  return <Part data-comp0="dialog-trigger" {...props} ref={triggerRef} {...trigger} />;
}
