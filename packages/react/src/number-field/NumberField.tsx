import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { dataAttr, useControllableState } from "@comp0/core";
import { useFieldFeedback, useFieldIds } from "../field/field-shared.js";
import { FieldProvider } from "../field/FieldProvider.js";
import { NumberFieldInput } from "./NumberFieldInput.js";
import { NumberFieldContext } from "./number-field-shared.js";
import { visuallyHiddenStyle } from "../visually-hidden/visually-hidden-shared.js";

export type NumberFieldProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> &
  AsProp & {
    id?: string | undefined;
    name?: string | undefined;
    value?: number | undefined;
    defaultValue?: number | undefined;
    onChange?: ((value: number) => void) | undefined;
    disabled?: boolean | undefined;
    invalid?: boolean | undefined;
    required?: boolean | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
  };

export function NumberField({
  as,
  children,
  id,
  name,
  value,
  defaultValue = 0,
  onChange,
  disabled,
  invalid,
  required,
  min,
  max,
  step,
  ...props
}: NumberFieldProps) {
  const ids = useFieldIds(id);
  const inputRef = useRef<HTMLInputElement>(null);
  const announcementTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [announcement, setAnnouncement] = useState("");
  const [announcementRequest, setAnnouncementRequest] = useState(0);
  const [numberValue, setNumber, numberState] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const resolvedDisabled = Boolean(disabled);
  const resolvedInvalid = Boolean(invalid);
  const feedback = useFieldFeedback(children, resolvedInvalid);
  const resolvedRequired = Boolean(required);
  const { controlId, descriptionId, errorId, labelId } = ids;
  const announceValue = () => setAnnouncementRequest((current) => current + 1);
  useLayoutEffect(() => {
    if (!announcementRequest) return;
    const input = inputRef.current;
    if (!input) return;
    // Read the committed input, including a consumer's freshly rendered value text.
    clearTimeout(announcementTimerRef.current);
    setAnnouncement(input.getAttribute("aria-valuetext") ?? input.value);
    announcementTimerRef.current = setTimeout(() => setAnnouncement(""), 2000);
  }, [announcementRequest]);

  useEffect(() => () => clearTimeout(announcementTimerRef.current), []);

  const fieldContext = {
    controlId,
    descriptionId,
    errorId,
    labelId,
    disabled: resolvedDisabled,
    invalid: resolvedInvalid,
    required: resolvedRequired,
    ...feedback,
  };

  const Part = partElement(as, "div");
  return (
    <NumberFieldContext
      value={{
        controlId,
        disabled: resolvedDisabled,
        inputRef,
        max,
        min,
        name,
        required: resolvedRequired,
        step,
        value: numberValue,
        announceValue,
        setValue: setNumber,
        valueState: numberState,
      }}
    >
      <FieldProvider value={fieldContext}>
        <Part
          data-comp0="number-field"
          {...props}
          data-disabled={dataAttr(resolvedDisabled)}
          data-invalid={dataAttr(resolvedInvalid)}
          data-required={dataAttr(resolvedRequired)}
        >
          <>
            {children ?? <NumberFieldInput />}
            <output style={visuallyHiddenStyle} aria-live="polite" aria-atomic="true">
              {announcement}
            </output>
          </>
        </Part>
      </FieldProvider>
    </NumberFieldContext>
  );
}
