import { type Selection } from "../internal/selection.js";
import { createRequiredContext } from "../internal/context.js";

/** A single group's value is one string; a multiple group's value is a list. */
export type ToggleButtonGroupValue = string | string[];

export type ToggleButtonGroupContextValue = {
  type: "single" | "multiple";
  selection: Selection;
  toggle: (value: string) => void;
};

// A ToggleButton also works on its own; the group provides null while it manages no selection.
export const [ToggleButtonGroupContext, , useToggleButtonGroupContext] =
  createRequiredContext<ToggleButtonGroupContextValue>("ToggleButtonGroup");
