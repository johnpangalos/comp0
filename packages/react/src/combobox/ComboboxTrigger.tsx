import { type ComponentProps, type MouseEvent, type ElementType } from "react";
import { describedBy, useFieldContext } from "../field/field-shared.js";
import { Button } from "../button/Button.js";
import { useDisclosureTrigger } from "../internal/disclosure-trigger.js";
import { type ButtonPartProps } from "../internal/button-part.js";
import { useComboboxContext } from "./combobox-shared.js";

export type ComboboxTriggerProps<TElement extends ElementType = "button"> =
  ButtonPartProps<TElement>;

/** Opens the suggestion popover. The default aria-label is the English "Show suggestions"; pass your own translation. */
export function ComboboxTrigger<TElement extends ElementType = "button">({
  as,
  disabled,
  onClick,
  ...props
}: ComboboxTriggerProps<TElement>) {
  const combobox = useComboboxContext("ComboboxTrigger");
  const { popover } = combobox;
  const field = useFieldContext();
  const resolvedDisabled = Boolean(disabled || combobox.disabled);
  const description = describedBy(field, props["aria-describedby"]);
  let ariaLabel = props["aria-label"];
  if (ariaLabel === undefined && props["aria-labelledby"] === undefined) {
    ariaLabel = "Show suggestions";
  }
  const trigger = useDisclosureTrigger({
    as,
    open: popover.open,
    onOpenChange: popover.setOpen,
    controls: combobox.listBoxId,
    haspopup: "listbox",
    props: {
      ...props,
      disabled: resolvedDisabled,
      onClick(event: MouseEvent<HTMLButtonElement>) {
        onClick?.(event);
        if (event.defaultPrevented || popover.open) return;
        event.currentTarget.ownerDocument.getElementById(combobox.inputId)?.focus();
      },
    },
  });

  return (
    <Button
      data-comp0="combobox-trigger"
      {...(props as ComponentProps<"button">)}
      as={as as "button" | undefined}
      aria-describedby={description || undefined}
      aria-invalid={props["aria-invalid"] ?? (field?.invalid || undefined)}
      aria-label={ariaLabel}
      {...trigger}
    />
  );
}
