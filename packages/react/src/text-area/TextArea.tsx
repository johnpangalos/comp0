import { useOptionalStoreSelector } from "../internal/value-store.js";
import { useComposedRefs, dataAttr, mergeProps, useFocusRing, useHover } from "@comp0/core";
import {
  useRef,
  type ChangeEvent,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { describedBy, useFieldContext } from "../field/field-shared.js";
import { useNativeValidation } from "../field/native-validation.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useAutocompleteContext } from "../autocomplete/autocomplete-shared.js";
import { useMentionFieldContext } from "../mention-field/mention-field-shared.js";
import { useFormReset } from "../internal/form-control-state.js";

export type TextAreaProps = ComponentProps<"textarea"> & AsProp;

export function TextArea({
  as,
  id,
  disabled: disabledProp,
  required: requiredProp,
  "aria-describedby": ariaDescribedBy,
  onChange,
  onInvalid,
  onKeyDown,
  ref,
  ...props
}: TextAreaProps) {
  const autocomplete = useAutocompleteContext();
  const activeId = useOptionalStoreSelector(autocomplete?.active, (id) => id);
  const mentionField = useMentionFieldContext();
  const field = useFieldContext();
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const disabled = Boolean(disabledProp ?? field?.disabled);
  const required = Boolean(requiredProp ?? field?.required);
  const { focusProps, isFocused, isFocusVisible } = useFocusRing<HTMLTextAreaElement>({ disabled });
  const { hoverProps, isHovered } = useHover<HTMLTextAreaElement>({ disabled });
  const description = describedBy(field, ariaDescribedBy);
  const textValue = field?.value ?? props.value ?? autocomplete?.inputValue;
  const invalid = props["aria-invalid"] ?? (field?.invalid || undefined);
  const validation = useNativeValidation();
  useFormReset({
    controlRef: textAreaRef,
    form: props.form,
    state: field?.valueState,
    readValue: (element) => element.value,
  });

  const composedRef = useComposedRefs(ref, autocomplete?.inputRef, textAreaRef);
  const Part = partElement(as, "textarea");
  return (
    <Part
      data-comp0="text-area"
      {...mergeProps(props, focusProps, hoverProps)}
      ref={composedRef}
      id={id ?? field?.controlId}
      value={textValue}
      disabled={disabled}
      required={required}
      aria-describedby={description || undefined}
      aria-invalid={invalid}
      aria-activedescendant={
        props["aria-activedescendant"] ??
        (!autocomplete?.disableVirtualFocus ? activeId || undefined : undefined)
      }
      aria-autocomplete={props["aria-autocomplete"] ?? (autocomplete ? "list" : undefined)}
      aria-controls={props["aria-controls"] ?? autocomplete?.collectionId}
      data-disabled={dataAttr(disabled)}
      data-focused={dataAttr(isFocused)}
      data-focus-visible={dataAttr(isFocusVisible)}
      data-hovered={dataAttr(isHovered)}
      data-invalid={dataAttr(Boolean(invalid))}
      data-required={dataAttr(required)}
      onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
        onChange?.(event);
        if (event.defaultPrevented) return;
        validation.onEdit(event.currentTarget);
        field?.setValue?.(event.currentTarget.value);
        const nativeEvent = event.nativeEvent as InputEvent;
        const mention = mentionField?.syncInput(event.currentTarget, true);
        const autocompleteValue = mentionField ? (mention?.query ?? "") : event.currentTarget.value;
        autocomplete?.setInputValue(autocompleteValue, nativeEvent.inputType);
      }}
      onInvalid={(event: FormEvent<HTMLTextAreaElement>) => {
        onInvalid?.(event);
        validation.onInvalid(event);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) autocomplete?.handleInputKeyDown(event);
      }}
    />
  );
}
