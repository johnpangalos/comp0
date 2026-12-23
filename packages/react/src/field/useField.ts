import { describedBy, useFieldContext } from "./field-shared.js";

/**
 * Connects a control comp0 does not own to the field around it. Spread `controlProps` on the
 * control so Label, Description and FieldError describe it. `value` and `setValue` follow a
 * TextField that owns its value (`value`, `defaultValue` or `onChange`). Outside a field every
 * property is empty, so the same control also works alone.
 */
export function useField() {
  const field = useFieldContext();
  const disabled = Boolean(field?.disabled);
  const invalid = Boolean(field?.invalid);
  const required = Boolean(field?.required);
  return {
    controlProps: {
      id: field?.controlId,
      disabled,
      required,
      "aria-labelledby": field?.labelId,
      "aria-describedby": describedBy(field) || undefined,
      "aria-invalid": invalid || undefined,
    },
    disabled,
    invalid,
    required,
    value: field?.value,
    setValue(value: string) {
      field?.setValue?.(value);
    },
  };
}
