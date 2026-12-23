import { type ElementType } from "react";
import { useComposedRefs } from "@comp0/core";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { partElement } from "../internal/polymorphic.js";
import { useTourContext } from "./tour-shared.js";

export type TourTriggerProps<TElement extends ElementType = "button"> = ButtonPartProps<TElement>;

export function TourTrigger<TElement extends ElementType = "button">({
  as,
  ref,
  ...props
}: TourTriggerProps<TElement>) {
  const tour = useTourContext("TourTrigger");
  const triggerRef = useComposedRefs(ref, tour.setTriggerElement);
  const trigger = useDisclosureTrigger({
    as,
    open: tour.open,
    // A tour has no toggle: the trigger only starts it, and the content closes it.
    onOpenChange: () => tour.start(),
    controls: tour.contentId,
    haspopup: "dialog",
    props,
  });

  const Part = partElement(as, "button");
  return <Part data-comp0="tour-trigger" {...props} ref={triggerRef} {...trigger} />;
}
