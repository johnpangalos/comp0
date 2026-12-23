import { type Selection } from "../internal/selection.js";
import { type ValueStore } from "../internal/value-store.js";
import { type RefObject } from "react";
import { type Collection } from "@comp0/core";
import { type LabelSeed } from "../internal/collection-pass.js";
import { createRequiredContext } from "../internal/context.js";
import { type PopoverContextValue } from "../internal/overlay/index.js";

// Keep typing/display state out of the context options subscribe to when app-supplied results
// are already filtered, and deliver selection through a store so selecting only updates 2 options.
export type ComboboxOptionsContextValue = {
  /** The option the input's aria-activedescendant points at; empty when none is active. */
  activeKey: ValueStore<string>;
  selection: Selection;
  disabled: boolean;
  listBoxId: string;
  /** The visible, mounted options. Filtered-out options are not registered. */
  collection: Collection;
  popover: PopoverContextValue;
  setActiveKey: (key: string) => void;
  setSelectedKey: (key: string) => void;
  /** Empty when allowEmptyCollection skips local filtering, keeping option renders flat while typing. */
  query: string;
  isItemVisible: (textValue: string) => boolean;
  /** Labels of the options as the server or a hydration render sees them. */
  seed: LabelSeed;
};

export const [ComboboxOptionsContext, useComboboxOptions] =
  createRequiredContext<ComboboxOptionsContextValue>("Combobox");

export type ComboboxContextValue = ComboboxOptionsContextValue & {
  invalid: boolean;
  required: boolean;
  displayValue: string;
  inputValue: string;
  selectedKey: string;
  inputId: string;
  labelId: string;
  descriptionId: string;
  form: string | undefined;
  inputRef: RefObject<HTMLInputElement | null>;
  setInputValue: (value: string) => void;
};

export const [ComboboxContext, useComboboxContext] =
  createRequiredContext<ComboboxContextValue>("Combobox");
