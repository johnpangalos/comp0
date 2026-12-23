import { type Selection } from "../internal/selection.js";
import { type Collection } from "@comp0/core";
import { type LabelSeed } from "../internal/collection-pass.js";
import { createRequiredContext } from "../internal/context.js";
import { type PopoverContextValue } from "../internal/overlay/index.js";

// Keep the changing trigger label out of the context read by every option.
type SelectOptionsValue = {
  selection: Selection;
  disabled: boolean;
  listBoxId: string;
  /** Mounted options stay available for typeahead while the listbox is closed. */
  collection: Collection;
  popover: PopoverContextValue;
  setSelectedKey: (key: string) => void;
  /** Labels of the options as the server or a hydration render sees them. */
  seed: LabelSeed;
};

export const [SelectOptionsContext, useSelectOptions] =
  createRequiredContext<SelectOptionsValue>("Select");

export type SelectContextValue = SelectOptionsValue & {
  selectedKey: string;
  triggerId: string;
  labelId: string;
  descriptionId: string;
  /** The selected label comes from the children walk until options mount. */
  selectedText: string | undefined;
};

export const [SelectContext, useSelectContext, useOptionalSelectContext] =
  createRequiredContext<SelectContextValue>("Select");
