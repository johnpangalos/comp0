import { type ComponentProps, type ElementType } from "react";
import { useComposedRefs } from "@comp0/core";
import { describedBy, useFieldContext } from "../field/field-shared.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { staticItemText } from "../internal/item-label.js";
import { Button } from "../button/Button.js";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { useDateRangePickerContext } from "./date-range-shared.js";
import { triggerAnchorStyle, usePopoverContext } from "../internal/overlay/index.js";

export type DateRangePickerTriggerProps<TElement extends ElementType = "button"> =
  ButtonPartProps<TElement>;

/** Opens the range calendar popover. The default aria-label is the English "Choose dates"; pass your own translation. */
export function DateRangePickerTrigger<TElement extends ElementType = "button">({
  as,
  ref,
  style,
  ...props
}: DateRangePickerTriggerProps<TElement>) {
  const picker = useDateRangePickerContext("DateRangePickerTrigger");
  // DateRangePicker provides the popover context together with its own, which the required read above guarantees.
  const popover = usePopoverContext()!;
  const field = useFieldContext();
  const disabled = Boolean(props.disabled || picker.disabled);
  const description = describedBy(field, props["aria-describedby"]);
  const composedRef = useComposedRefs(ref, popover.setTriggerElement);
  const trigger = useDisclosureTrigger({
    as,
    open: popover.open,
    onOpenChange: popover.setOpen,
    id: popover.triggerId,
    controls: popover.contentId,
    haspopup: "dialog",
    props: { ...props, disabled },
  });
  let ariaLabel = props["aria-label"];
  if (
    ariaLabel === undefined &&
    props["aria-labelledby"] === undefined &&
    !staticItemText(props.children).trim()
  ) {
    ariaLabel = "Choose dates";
  }

  return (
    <Button
      data-comp0="date-range-picker-trigger"
      {...(props as ComponentProps<"button">)}
      as={as as "button" | undefined}
      ref={composedRef}
      style={triggerAnchorStyle(popover.triggerId, style)}
      aria-describedby={description || undefined}
      aria-invalid={props["aria-invalid"] ?? (field?.invalid || undefined)}
      aria-label={ariaLabel}
      {...trigger}
    />
  );
}
