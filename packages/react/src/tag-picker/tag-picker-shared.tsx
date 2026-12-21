import { type RefObject } from "react";
import { createRequiredContext } from "../internal/context.js";
import { type Selection } from "../internal/selection.js";

export type TagPickerContextValue = {
  selection: Selection;
  disabled: boolean;
  form: string | undefined;
  inputRef: RefObject<HTMLInputElement | null>;
  addOption: (value: string, label: string) => void;
  registerOptionLabel: (value: string, label: string) => void;
};

export const [TagPickerContext, useTagPickerContext] =
  createRequiredContext<TagPickerContextValue>("TagPicker");
