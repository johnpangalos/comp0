import {
  useId,
  useLayoutEffect,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type FocusEvent,
  type InputEvent,
  type KeyboardEvent,
} from "react";
import { useComposedRefs, dataAttr, useCollectionNavigation } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { writingDirection } from "../internal/writing-direction.js";
import { acceptedCharacters, usePinInputContext } from "./pin-input-shared.js";

export type PinInputFieldProps = Omit<
  ComponentProps<"input">,
  "type" | "value" | "defaultValue" | "onChange" | "maxLength"
> &
  AsProp;

/**
 * One character of the code: a native single-character input. Give each
 * field its own aria-label such as "Digit 1". Typing fills and advances,
 * Backspace clears or moves back, arrows move, and pasting distributes the
 * clipboard code from this field on. The first field advertises
 * autocomplete="one-time-code" so the platform can offer the received code.
 */
export function PinInputField({
  as,
  autoComplete,
  inputMode,
  disabled,
  readOnly,
  onBeforeInput,
  onKeyDown,
  onPaste,
  onFocus,
  ref,
  ...props
}: PinInputFieldProps) {
  const context = usePinInputContext("PinInputField");
  const key = useId();
  const navigate = useCollectionNavigation();
  const [element, setElement] = useState<HTMLInputElement | null>(null);
  const { collection } = context;
  const fieldDisabled = Boolean(disabled);
  const resolvedDisabled = context.disabled || fieldDisabled;

  useLayoutEffect(() => {
    if (!element) return;
    collection.register({ key, textValue: "", disabled: fieldDisabled, element });
    return () => {
      collection.unregister(key, element);
    };
  }, [collection, element, key, fieldDisabled]);

  const index = context.order.indexOf(key);
  const character = index >= 0 ? context.value.charAt(index) : "";
  let resolvedAutoComplete = autoComplete;
  if (resolvedAutoComplete === undefined && index === 0) resolvedAutoComplete = "one-time-code";
  let resolvedInputMode = inputMode;
  if (resolvedInputMode === undefined && context.type === "numeric") resolvedInputMode = "numeric";

  const composedRef = useComposedRefs(ref, setElement);
  const Part = partElement(as, "input");
  return (
    <Part
      data-comp0="pin-input-field"
      {...props}
      ref={composedRef}
      form={context.form ?? props.form}
      type={context.mask ? "password" : "text"}
      value={character}
      maxLength={1}
      autoComplete={resolvedAutoComplete}
      inputMode={resolvedInputMode}
      disabled={resolvedDisabled}
      readOnly={readOnly}
      data-disabled={dataAttr(resolvedDisabled)}
      // A code inserted in one go (a keyboard's one-time-code suggestion) is cut to maxLength
      // before the input event, so it is only whole here.
      onBeforeInput={(event: InputEvent<HTMLInputElement>) => {
        onBeforeInput?.(event);
        if (event.defaultPrevented || index < 0 || event.data.length < 2) return;
        event.preventDefault();
        const text = acceptedCharacters(event.data, context.type);
        if (text) context.pasteCode(index, text);
      }}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        if (index < 0) return;
        const raw = event.currentTarget.value;
        if (raw === "") {
          context.clearCharacter(index);
          return;
        }
        const typed = acceptedCharacters(raw, context.type);
        // Rejected characters change nothing; React snaps the input back.
        if (!typed) return;
        if (typed.length > 1) {
          context.pasteCode(index, typed);
          return;
        }
        context.setCharacter(index, typed);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || resolvedDisabled || index < 0) return;
        if (event.key === "Backspace") {
          if (character && readOnly) return;
          event.preventDefault();
          if (character) context.clearCharacter(index);
          else context.focusField(index - 1);
        }
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          const target = navigate(event.key, collection.items(), key, {
            orientation: "horizontal",
            dir: writingDirection(event.currentTarget),
            typeahead: false,
          });
          if (target) collection.get(target)?.element?.focus();
        }
      }}
      onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
        onPaste?.(event);
        if (event.defaultPrevented || resolvedDisabled || readOnly || index < 0) return;
        event.preventDefault();
        const text = acceptedCharacters(event.clipboardData.getData("text"), context.type);
        if (!text) return;
        context.pasteCode(index, text);
      }}
      onFocus={(event: FocusEvent<HTMLInputElement>) => {
        onFocus?.(event);
        event.currentTarget.select();
      }}
    />
  );
}
