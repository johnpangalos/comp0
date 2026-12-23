import { useSelectionState } from "../internal/selection.js";
import { useRef, type ComponentProps } from "react";
import { useComposedRefs, dataAttr, useCollection } from "@comp0/core";
import { describedBy, useFieldFeedback, useFieldIds } from "../field/field-shared.js";
import { FieldProvider } from "../field/FieldProvider.js";
import { visuallyHiddenInputStyle } from "../internal/visually-hidden-input.js";
import { useFormReset } from "../internal/form-control-state.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { CheckboxGroupContext, type CheckboxGroupItem } from "./checkbox-shared.js";

export type CheckboxGroupProps<T extends string = string> = Omit<
  ComponentProps<"fieldset">,
  "value" | "defaultValue" | "onChange"
> &
  AsProp & {
    value?: T[] | undefined;
    defaultValue?: NoInfer<T>[] | undefined;
    /** Receives the next selected-value array rather than a native ChangeEvent. */
    onChange?: ((value: T[]) => void) | undefined;
    invalid?: boolean | undefined;
    required?: boolean | undefined;
  };

export function CheckboxGroup<T extends string = string>({
  as,
  children,
  id,
  value,
  defaultValue = [],
  onChange,
  invalid,
  required,
  name,
  ref,
  ...props
}: CheckboxGroupProps<T>) {
  const ids = useFieldIds(id);
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  const collection = useCollection<CheckboxGroupItem>();
  const {
    value: selectedValues,
    selection,
    change: setSelected,
    state: selectedState,
  } = useSelectionState<string[]>({
    value,
    defaultValue,
    onChange: onChange as ((value: string[]) => void) | undefined,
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
    readValue: () =>
      collection
        .items()
        .filter((item) => item.element?.checked)
        .map((item) => item.key),
  });

  const change = (nextValue: string, selected: boolean) => {
    setSelected((current) => {
      if (selected) return [...new Set([...current, nextValue])];
      return current.filter((item) => item !== nextValue);
    });
  };

  const control = {
    name,
    form: props.form,
    disabled,
    invalid: resolvedInvalid,
    collection,
    onChange: change,
  };
  const composedRef = useComposedRefs(fieldsetRef, ref);
  const Part = partElement(as, "fieldset");
  return (
    <FieldProvider value={fieldContext}>
      <CheckboxGroupContext value={{ selection, control }}>
        <Part
          data-comp0="checkbox-group"
          {...props}
          ref={composedRef}
          id={id}
          name={name}
          disabled={disabled}
          aria-describedby={
            describedBy({ ...ids, invalid: resolvedInvalid, ...feedback }) || undefined
          }
          aria-invalid={resolvedInvalid || undefined}
          data-disabled={dataAttr(disabled)}
          data-invalid={dataAttr(resolvedInvalid)}
          data-required={dataAttr(resolvedRequired)}
        >
          <>
            {resolvedRequired && (
              <input
                aria-hidden="true"
                checked={selectedValues.length > 0}
                disabled={disabled}
                form={props.form}
                onChange={() => undefined}
                onInvalid={(event) => {
                  event.preventDefault();
                  collection.enabledItems()[0]?.element?.focus();
                }}
                required
                style={visuallyHiddenInputStyle}
                tabIndex={-1}
                type="checkbox"
              />
            )}
            {children}
          </>
        </Part>
      </CheckboxGroupContext>
    </FieldProvider>
  );
}
