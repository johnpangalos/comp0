import { type ComponentProps } from "react";
import { useBusy } from "../internal/busy.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreSelector } from "../internal/value-store.js";
import { useAutocompleteContext } from "./autocomplete-shared.js";

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Status is advisory feedback, not a calculation result. */

export type AutocompleteEmptyProps = Omit<ComponentProps<"div">, "role"> & AsProp;

/**
 * A status that shows its children only while the typed query matches nothing. It stays in the
 * page while empty, so screen readers announce the message when it appears.
 */
export function AutocompleteEmpty({ as, children, ...props }: AutocompleteEmptyProps) {
  const autocomplete = useAutocompleteContext();
  if (!autocomplete) throw new Error("AutocompleteEmpty must be used within Autocomplete.");
  const empty = useStoreSelector(autocomplete.empty, (value) => value);
  const busy = useBusy();
  const Part = partElement(as, "div");
  return (
    <Part data-comp0="autocomplete-empty" {...props} role="status">
      {empty && !busy ? children : null}
    </Part>
  );
}
