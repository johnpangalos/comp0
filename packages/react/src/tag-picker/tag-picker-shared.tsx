import { type RefObject } from "react";
import { createRequiredContext } from "../internal/context.js";

export type TagPickerContextValue = {
  selected: ReadonlySet<string>;
  disabled: boolean;
  form: string | undefined;
  inputRef: RefObject<HTMLInputElement | null>;
  addOption: (value: string, label: string) => void;
  registerOptionLabel: (value: string, label: string) => void;
};

export const [TagPickerContext, useTagPickerContext] =
  createRequiredContext<TagPickerContextValue>("TagPicker");
