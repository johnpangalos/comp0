import { useSelectionState } from "../internal/selection.js";
import { useId, useRef, type ComponentProps } from "react";
import { useComposedRefs, dataAttr } from "@comp0/core";
import { describedBy, useFieldFeedback, useFieldIds } from "../field/field-shared.js";
import { FieldProvider } from "../field/FieldProvider.js";
import { useFormReset } from "../internal/form-control-state.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { RadioGroupContext } from "./radio-shared.js";

export type RadioGroupProps<T extends string = string> = Omit<
  ComponentProps<"fieldset">,
  "value" | "defaultValue" | "onChange"
> &
  AsProp & {
    value?: T | undefined;
    defaultValue?: NoInfer<T> | undefined;
    /** Receives the next selected radio value rather than a native ChangeEvent. */
    onChange?: ((value: T) => void) | undefined;
    invalid?: boolean | undefined;
    required?: boolean | undefined;
  };

export function RadioGroup<T extends string = string>({
  as,
  children,
  id,
  value,
  defaultValue,
  onChange,
  invalid,
  required,
  name,
  ref,
  ...props
}: RadioGroupProps<T>) {
  const generatedName = useId();
  const ids = useFieldIds(id);
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  const {
    selection,
    change: setSelected,
    state: selectedState,
  } = useSelectionState<string>({
    value,
    defaultValue: defaultValue ?? "",
    onChange: onChange as ((value: string) => void) | undefined,
  });
  const disabled = Boolean(props.disabled);
  const resolvedInvalid = Boolean(invalid);
  const feedback = useFieldFeedback(children, resolvedInvalid);
  const resolvedRequired = Boolean(required);
  const { controlId, descriptionId, errorId, labelId } = ids;
  const fieldContext = {
    controlId,
    descriptionId,
    errorId,
    labelId,
    disabled,
    invalid: resolvedInvalid,
    required: resolvedRequired,
    ...feedback,
  };
  useFormReset({
    controlRef: fieldsetRef,
    form: props.form,
    state: selectedState,
    readValue: (element) =>
      element.querySelector<HTMLInputElement>("input[type=radio]:checked")?.value ?? "",
  });

  const control = {
    name: name ?? generatedName,
    form: props.form,
    disabled,
    required: resolvedRequired,
    onChange: setSelected,
  };
  const composedRef = useComposedRefs(fieldsetRef, ref);
  const Part = partElement(as, "fieldset");
  return (
    <FieldProvider value={fieldContext}>
      <RadioGroupContext value={{ selection, control }}>
        <Part
          data-comp0="radio-group"
          {...props}
          ref={composedRef}
          id={id}
          name={name}
          role={props.role ?? "radiogroup"}
          disabled={disabled}
          aria-describedby={
            describedBy({ ...ids, invalid: resolvedInvalid, ...feedback }) || undefined
          }
          aria-invalid={resolvedInvalid || undefined}
          aria-required={resolvedRequired || undefined}
          data-disabled={dataAttr(disabled)}
          data-invalid={dataAttr(resolvedInvalid)}
          data-required={dataAttr(resolvedRequired)}
        >
          {children}
        </Part>
      </RadioGroupContext>
    </FieldProvider>
  );
}
