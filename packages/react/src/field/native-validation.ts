import { useEffect, useRef, type SyntheticEvent } from "react";
import { useFieldContext } from "./field-shared.js";

type NativeControl = HTMLInputElement | HTMLTextAreaElement;

function isInvalidControl(element: Element) {
  const control = element as Partial<NativeControl>;
  return Boolean(control.willValidate && control.validity && !control.validity.valid);
}

/**
 * Lets the browser's constraint validation drive the surrounding field when it asks for it with
 * `validate="native"`: a failed submit stores the control's message in the field instead of
 * showing the browser's bubble, later edits update or clear it, and a form reset clears it.
 */
export function useNativeValidation() {
  const controlRef = useRef<NativeControl | null>(null);
  const field = useFieldContext();
  const report = field?.setValidationMessage;
  const reported = Boolean(field?.validationMessage);

  useEffect(() => {
    const form = controlRef.current?.form;
    if (!reported || !report || !form) return;
    const onReset = (event: Event) => {
      queueMicrotask(() => {
        if (!event.defaultPrevented) report("");
      });
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [report, reported]);

  return {
    onInvalid(event: SyntheticEvent<NativeControl>) {
      if (event.defaultPrevented || !report) return;
      event.preventDefault();
      const control = event.currentTarget;
      controlRef.current = control;
      report(control.validationMessage);
      // Cancelling the event also cancels the browser's focus on the first invalid control.
      const first = control.form ? [...control.form.elements].find(isInvalidControl) : control;
      if (first === control) control.focus();
    },
    onEdit(control: NativeControl) {
      if (reported) report?.(control.validationMessage);
    },
  };
}
