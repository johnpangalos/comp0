import { useSyncExternalStore, type ComponentProps } from "react";
import { useBusy } from "../internal/busy.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useComboboxContext } from "./combobox-shared.js";

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Status is advisory feedback, not a calculation result. */

export type ComboboxEmptyProps = Omit<ComponentProps<"div">, "role"> & AsProp;

/**
 * A status that shows its children only while the open results have no option for the typed text.
 * Place it outside ComboboxPopover: it has to be in the page before the message appears.
 */
export function ComboboxEmpty({ as, children, ...props }: ComboboxEmptyProps) {
  const { collection, popover, inputValue } = useComboboxContext("ComboboxEmpty");
  const empty = useSyncExternalStore(
    collection.subscribe,
    () => collection.items().length === 0,
    () => false,
  );
  const busy = useBusy();
  const shown = empty && popover.open && inputValue !== "" && !busy;
  const Part = partElement(as, "div");
  return (
    <Part data-comp0="combobox-empty" {...props} role="status">
      {shown ? children : null}
    </Part>
  );
}
