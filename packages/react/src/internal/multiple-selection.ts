import { useSyncExternalStore } from "react";
import { type Selection, useSelectionState } from "./selection.js";
import { type ItemSelection, useItemSelection } from "./tab-stop.js";

export type SelectionChange = ((value: string) => void) | ((value: string[]) => void) | undefined;

type SelectionOptions = {
  type: "single" | "multiple";
  value: string | string[] | undefined;
  defaultValue: string | string[] | undefined;
  onChange: SelectionChange;
};

/**
 * Selection for a roving collection that holds one value or, with `type="multiple"`, a list.
 * The tab stop resolves under `selection` in both. A list only seeds it with its first value:
 * from then on the stop follows focus, because toggling an item must not move it.
 */
export function useSingleOrMultipleSelection({
  type,
  value,
  defaultValue,
  onChange,
}: SelectionOptions) {
  const multiple = type === "multiple";
  const values = multiple ? (value as string[] | undefined) : undefined;
  const defaultValues = multiple ? (defaultValue as string[] | undefined) : undefined;
  const [selection, selectOne] = useItemSelection({
    value: multiple ? undefined : (value as string | undefined),
    defaultValue: multiple
      ? ((values ?? defaultValues)?.[0] ?? "")
      : ((defaultValue as string | undefined) ?? ""),
    onChange: multiple ? undefined : (onChange as ((value: string) => void) | undefined),
  });
  const list = useSelectionState<string[]>({
    value: values,
    defaultValue: defaultValues ?? [],
    onChange: multiple ? (onChange as ((value: string[]) => void) | undefined) : undefined,
  });

  const { change } = list;
  const select = (key: string) => {
    if (!multiple) {
      selectOne(key);
      return;
    }
    change((current) => {
      if (current.includes(key)) return current.filter((entry) => entry !== key);
      return [...current, key];
    });
  };

  return { selection, selectedValues: multiple ? list.selection : null, select };
}

/** Whether an item is selected, from one subscription in either selection type. */
export function useIsItemSelected(
  selection: ItemSelection,
  selectedValues: Selection | null,
  key: string,
) {
  const subscribe = (listener: () => void) =>
    selectedValues ? selectedValues.subscribeKey(key, listener) : selection.subscribe(listener);
  const read = () => (selectedValues ? selectedValues.has(key) : selection.get().value === key);
  return useSyncExternalStore(subscribe, read, read);
}
