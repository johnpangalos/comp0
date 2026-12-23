import { useSelectionState } from "../internal/selection.js";
import { type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  ToggleButtonGroupContext,
  type ToggleButtonGroupContextValue,
  type ToggleButtonGroupValue,
} from "./toggle-button-shared.js";
export type { ToggleButtonGroupValue } from "./toggle-button-shared.js";

function toValues(value: ToggleButtonGroupValue) {
  if (Array.isArray(value)) return value;
  if (value) return [value];
  return [];
}

type ToggleButtonGroupBaseProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> &
  AsProp & {
    orientation?: "horizontal" | "vertical" | undefined;
  };

type SingleToggleButtonGroupProps<T extends string> = {
  type?: "single" | undefined;
  value?: T | "" | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  /** Receives the next selection ("" when the group empties) rather than a DOM ChangeEvent. */
  onChange?: ((value: T | "") => void) | undefined;
};

type MultipleToggleButtonGroupProps<T extends string> = {
  type: "multiple";
  value?: T[] | undefined;
  defaultValue?: NoInfer<T>[] | undefined;
  onChange?: ((value: T[]) => void) | undefined;
};

export type ToggleButtonGroupProps<T extends string = string> = ToggleButtonGroupBaseProps &
  (SingleToggleButtonGroupProps<T> | MultipleToggleButtonGroupProps<T>);

export function ToggleButtonGroup<T extends string = string>({
  as,
  orientation = "horizontal",
  type,
  value,
  defaultValue,
  onChange,
  ...props
}: ToggleButtonGroupProps<T>) {
  const selectionEnabled =
    type !== undefined ||
    value !== undefined ||
    defaultValue !== undefined ||
    onChange !== undefined;
  const resolvedType = type ?? "single";
  const { selection, change: setSelected } = useSelectionState<ToggleButtonGroupValue>({
    value,
    defaultValue: defaultValue ?? (resolvedType === "multiple" ? [] : ""),
    onChange: onChange as ((value: ToggleButtonGroupValue) => void) | undefined,
  });

  const toggle = (buttonValue: string) => {
    if (resolvedType === "multiple") {
      setSelected((current) => {
        const values = toValues(current);
        if (values.includes(buttonValue)) return values.filter((entry) => entry !== buttonValue);
        return [...values, buttonValue];
      });
      return;
    }
    setSelected((current) => (current === buttonValue ? "" : buttonValue));
  };

  let context: ToggleButtonGroupContextValue | null = null;
  if (selectionEnabled) context = { type: resolvedType, selection, toggle };

  const Part = partElement(as, "div");
  return (
    <ToggleButtonGroupContext value={context}>
      <Part
        data-comp0="toggle-button-group"
        {...props}
        role={props.role ?? "group"}
        data-orientation={orientation}
      />
    </ToggleButtonGroupContext>
  );
}
