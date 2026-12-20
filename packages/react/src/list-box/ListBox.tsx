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
import { useItemSelection, useTabStopStore } from "../internal/tab-stop.js";
import { writingDirection } from "../internal/writing-direction.js";
import { ListBoxContext } from "./list-box-shared.js";

export type ListBoxProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> &
  AsProp & {
    value?: string | undefined;
    defaultValue?: string | undefined;
    onChange?: ((value: string) => void) | undefined;
    orientation?: "vertical" | "horizontal" | undefined;
  };

export function ListBox({
  as,
  value,
  defaultValue,
  onChange,
  orientation = "vertical",
  onFocus,
  onKeyDown,
  children,
  ref,
  ...props
}: ListBoxProps) {
  const autocomplete = useAutocompleteContext();
  const mentionField = useMentionFieldListBoxContext();
  const collectionId = props.id ?? mentionField?.id ?? autocomplete?.defaultCollectionId;
  const setAutocompleteCollectionId = autocomplete?.setCollectionId;
  const attachAutocompleteCollection = autocomplete?.attachCollection;
  const [selection, setSelected] = useItemSelection({
    value: mentionField ? "" : value,
    defaultValue: defaultValue ?? "",
    onChange(nextValue) {
      onChange?.(nextValue);
      mentionField?.select(nextValue);
    },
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
        {...props}
        ref={composedRef}
        id={collectionId}
        role="listbox"
        aria-labelledby={labelledBy}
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
          setSelected(key);
          collection.get(key)?.element?.focus();
        }}
      >
        {children}
      </Part>
    </ListBoxContext>
  );
}
