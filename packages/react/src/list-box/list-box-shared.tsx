import { type Collection } from "@comp0/core";
import { type CollectionSeed } from "../internal/collection-pass.js";
import { createRequiredContext } from "../internal/context.js";
import { type Selection } from "../internal/selection.js";
import { type ItemSelection, type TabStopStore } from "../internal/tab-stop.js";

export type ListBoxContextValue = {
  /** What the collection pass and the options fill on the server and while hydrating. */
  seed: CollectionSeed;
  /** The one option rendered with tabIndex 0; options read it with `useIsTabStop`. */
  tabStops: TabStopStore;
  /** The numbered selection the stop is resolved under. */
  selection: ItemSelection;
  /** The selected values with `type="multiple"`; null when one value is selected. */
  selectedValues: Selection | null;
  /** Records the option that holds focus or was chosen, so the stop stays on it. */
  setFocusedKey: (key: string) => void;
  setSelectedKey: (key: string) => void;
  /** The option registry; each option registers and unregisters itself on this stable object. */
  collection: Collection;
};

export const [ListBoxContext, useListBoxContext] =
  createRequiredContext<ListBoxContextValue>("ListBox");
