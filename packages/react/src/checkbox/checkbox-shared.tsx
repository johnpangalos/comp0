import { type Selection } from "../internal/selection.js";
import { type Collection, type CollectionItem } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";

/** A group member: keyed by the checkbox value, backed by its native input. */
export type CheckboxGroupItem = CollectionItem & { element: HTMLInputElement | null };

export type CheckboxGroupContextValue = {
  selection: Selection;
  control: {
    name?: string | undefined;
    form?: string | undefined;
    disabled?: boolean | undefined;
    invalid: boolean;
    /** The group's checkboxes in document order. */
    collection: Collection<CheckboxGroupItem>;
    onChange: (value: string, checked: boolean) => void;
  };
};

// A Checkbox also works on its own, so it reads the group optionally.
export const [CheckboxGroupContext, , useCheckboxGroupContext] =
  createRequiredContext<CheckboxGroupContextValue>("CheckboxGroup");
