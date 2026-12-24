import { type ComponentProps, type ElementType } from "react";
import { useComposedRefs } from "@comp0/core";
import { describedBy, useFieldContext } from "../field/field-shared.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { Button } from "../button/Button.js";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { useColorPickerContext } from "./color-picker-shared.js";
import { staticItemText } from "../internal/item-label.js";
import { triggerAnchorStyle, usePopoverContext } from "../internal/overlay/index.js";

export type ColorPickerTriggerProps<TElement extends ElementType = "button"> =
  ButtonPartProps<TElement>;

export function ColorPickerTrigger<TElement extends ElementType = "button">({
  as,
  ref,
  style,
  ...props
}: ColorPickerTriggerProps<TElement>) {
  const picker = useColorPickerContext("ColorPickerTrigger");
  // ColorPicker provides the popover context together with its own, which the required read above guarantees.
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
  if (ariaLabel === undefined && props["aria-labelledby"] === undefined) {
    ariaLabel = "Choose color";
    if (props.children != null) {
      const text = staticItemText(props.children).replace(/\s+/g, " ").trim();
      // ColorPickerValue renders the current hex even without explicit children.
      if (!text) ariaLabel = `Choose color: ${picker.value}`;
      else ariaLabel = text.includes(picker.value) ? text : `${text} ${picker.value}`;
    }
  }

  // A Label in the picker names the trigger too: "Accent color Choose color: #0d9488".
  // Without one the missing id is ignored and the trigger's own label is the name.
  let ariaLabelledBy = props["aria-labelledby"];
  if (ariaLabelledBy === undefined && props["aria-label"] === undefined && field) {
    ariaLabelledBy = `${field.labelId} ${popover.triggerId}`;
  }

  return (
    <Button
      data-comp0="color-picker-trigger"
      {...(props as ComponentProps<"button">)}
      as={as as "button" | undefined}
      ref={composedRef}
      style={triggerAnchorStyle(popover.triggerId, style)}
      aria-describedby={description || undefined}
      aria-invalid={props["aria-invalid"] ?? (field?.invalid || undefined)}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      data-value={picker.value}
      {...trigger}
    />
  );
}
