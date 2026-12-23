import { memo } from "react";
import { useSelected } from "../internal/selection.js";
import { dataAttr, useControllableState } from "@comp0/core";
import { Button, type ButtonProps } from "../button/Button.js";
import {
  useToggleButtonGroupContext,
  type ToggleButtonGroupContextValue,
} from "./toggle-button-shared.js";

export type ToggleButtonProps = Omit<ButtonProps, "onChange" | "value"> & {
  selected?: boolean | undefined;
  defaultSelected?: boolean | undefined;
  /** Receives the next on state rather than a DOM ChangeEvent. */
  onChange?: ((selected: boolean) => void) | undefined;
  /** Identifies the button inside a ToggleButtonGroup that manages selection. */
  value?: string | undefined;
};

export function ToggleButton(props: ToggleButtonProps) {
  const group = useToggleButtonGroupContext();
  const selected = useSelected(group?.selection, props.value);
  let groupSelected: boolean | undefined;
  if (group && props.value !== undefined) {
    groupSelected = selected && (group.type === "multiple" || props.value !== "");
  }
  return <ToggleControl {...props} groupSelected={groupSelected} toggle={group?.toggle} />;
}

// A controlled change replaces the group selection. Only controls whose
// own props changed need to render, even when the parent rebuilds its JSX.
const ToggleControl = memo(function ToggleControl({
  groupSelected,
  toggle,
  selected: selectedProp,
  defaultSelected = false,
  onChange,
  onClick,
  value,
  ...props
}: ToggleButtonProps & {
  groupSelected: boolean | undefined;
  toggle: ToggleButtonGroupContextValue["toggle"] | undefined;
}) {
  const [standaloneSelected, setStandaloneSelected] = useControllableState({
    value: selectedProp,
    defaultValue: defaultSelected,
    onChange,
  });
  const selected = groupSelected ?? standaloneSelected;

  return (
    <Button
      data-comp0="toggle-button"
      {...props}
      value={value}
      aria-pressed={selected}
      data-selected={dataAttr(selected)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (toggle && value !== undefined) {
          toggle(value);
          onChange?.(!selected);
          return;
        }
        setStandaloneSelected((current) => !current);
      }}
    />
  );
});
