import {
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { useComposedRefs, useCollection, useCollectionNavigation } from "@comp0/core";
import { type ListBoxContextValue } from "./list-box-shared.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useAutocompleteContext } from "../autocomplete/autocomplete-shared.js";
import { useMentionFieldListBoxContext } from "../mention-field/mention-field-shared.js";
import { useCollectionPass, useCollectionSeed } from "../internal/collection-pass.js";
import { useRenderedId } from "../internal/rendered-id.js";
import { useSingleOrMultipleSelection } from "../internal/multiple-selection.js";
import { useTabStopStore } from "../internal/tab-stop.js";
import { writingDirection } from "../internal/writing-direction.js";
import { ListBoxContext } from "./list-box-shared.js";

type SingleListBoxProps<T extends string> = {
  type?: "single" | undefined;
  value?: T | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  /** Receives the selected option value rather than a DOM ChangeEvent. */
  onChange?: ((value: T) => void) | undefined;
};

type MultipleListBoxProps<T extends string> = {
  /** Lets every option be toggled on its own; the value is a list. */
  type: "multiple";
  value?: T[] | undefined;
  defaultValue?: NoInfer<T>[] | undefined;
  /** Receives the next list of selected option values. */
  onChange?: ((value: T[]) => void) | undefined;
};

export type ListBoxProps<T extends string = string> = Omit<
  ComponentProps<"div">,
  "defaultValue" | "onChange"
> &
  AsProp & {
    orientation?: "vertical" | "horizontal" | undefined;
  } & (SingleListBoxProps<T> | MultipleListBoxProps<T>);

export function ListBox<T extends string = string>({
  as,
  value,
  defaultValue,
  onChange,
  type = "single",
  orientation = "vertical",
  onFocus,
  onKeyDown,
  children,
  ref,
  ...props
}: ListBoxProps<T>) {
  const autocomplete = useAutocompleteContext();
  const mentionField = useMentionFieldListBoxContext();
  const collectionId = props.id ?? mentionField?.id ?? autocomplete?.defaultCollectionId;
  const setAutocompleteCollectionId = autocomplete?.setCollectionId;
  const attachAutocompleteCollection = autocomplete?.attachCollection;
  // Choosing in a mention field inserts text, so nothing stays selected.
  const multiple = type === "multiple" && !mentionField;
  let handleChange = onChange as ((value: string) => void) | undefined;
  if (mentionField) {
    handleChange = (nextValue) => {
      (onChange as ((value: string) => void) | undefined)?.(nextValue);
      mentionField.select(nextValue);
    };
  }
  const {
    selection,
    selectedValues,
    select: setSelected,
  } = useSingleOrMultipleSelection({
    type: multiple ? "multiple" : "single",
    value: mentionField ? "" : value,
    defaultValue,
    onChange: handleChange,
  });
  const navigate = useCollectionNavigation();
  const listRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, listRef);
  const collection = useCollection();
  // The option that last held focus or was chosen, recorded under the selection current at the
  // time: any change of selection drops it (clearing to "" keeps it), so a value that returns
  // later cannot revive a stale record. The stop lives outside React state, so a focus move
  // re-renders only the two options whose tabIndex changes (bench:
  // collection-tab-stop.bench.tsx, PERFORMANCE.md).
  // On the server and while hydrating, the options are collected before they render, so the
  // stop is already resolved in server HTML.
  const seed = useCollectionSeed();
  const pass = useCollectionPass(seed, children);
  const tabStops = useTabStopStore(collection, seed);
  const setFocusedKey = (key: string) => {
    tabStops.focus(key, selection.get());
  };

  const context: ListBoxContextValue = {
    seed,
    tabStops,
    selection,
    selectedValues,
    setFocusedKey,
    setSelectedKey: setSelected,
    collection,
  };

  useLayoutEffect(() => {
    if (!collectionId || !setAutocompleteCollectionId || !attachAutocompleteCollection) return;
    setAutocompleteCollectionId(collectionId);
    const detach = attachAutocompleteCollection(collection);
    return () => {
      detach();
      setAutocompleteCollectionId((currentId) =>
        currentId === collectionId ? undefined : currentId,
      );
    };
  }, [attachAutocompleteCollection, collection, collectionId, setAutocompleteCollectionId]);

  // Reference the mention field's label only when one is rendered.
  const mentionLabel = useRenderedId(listRef, mentionField?.labelId, mentionField);
  let labelledBy = props["aria-labelledby"];
  if (props["aria-label"]) labelledBy = undefined;
  else labelledBy = labelledBy ?? mentionLabel;

  const Part = partElement(as, "div");
  return (
    <ListBoxContext value={context}>
      {pass}
      <Part
        data-comp0="list-box"
        {...props}
        ref={composedRef}
        id={collectionId}
        role="listbox"
        aria-labelledby={labelledBy}
        aria-multiselectable={multiple || undefined}
        aria-orientation={orientation}
        data-orientation={orientation}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          if (event.defaultPrevented) return;
          const option = collection
            .items()
            .find((item) => item.element?.contains(event.target as Node));
          if (option && !option.disabled) setFocusedKey(option.key);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          // A letter with Ctrl or Command is the browser's shortcut, not typeahead. AltGr,
          // which types letters, reports Ctrl together with Alt.
          const shortcut = event.metaKey || (event.ctrlKey && !event.altKey);
          if (shortcut && event.key.length === 1) return;
          // Arrows move from the option holding focus, not from the selection, so a controlled
          // value that rejects the move still advances to the next option.
          const key = navigate(event.key, collection.items(), tabStops.get(selection.get()), {
            orientation,
            dir: writingDirection(event.currentTarget),
            loop: true,
          });
          if (!key) return;
          event.preventDefault();
          setFocusedKey(key);
          // In a list of toggles, arrows only move focus.
          if (!multiple) setSelected(key);
          collection.get(key)?.element?.focus();
        }}
      >
        {children}
      </Part>
    </ListBoxContext>
  );
}
