import { useCollectionBatch } from "../internal/collection-batch.js";
import { useValueStore } from "../internal/value-store.js";
import { useCallback, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  getRovingFocusTarget,
  useControllableState,
  type Collection,
  type CollectionItem,
} from "@comp0/core";
import { isComposingKey } from "../internal/ime.js";
import {
  AutocompleteContext,
  AutocompleteOptionContext,
  type AutocompleteContextValue,
} from "./autocomplete-shared.js";

function visible(item: CollectionItem) {
  return item.element !== null && item.element.closest("[hidden], [aria-hidden='true']") === null;
}

export type AutocompleteProps = {
  children: ReactNode;
  /** Filters rendered collection items. Omit when the caller supplies an already filtered list. Items whose child text cannot be read during render must provide textValue or aria-label. */
  filter?: ((textValue: string, inputValue: string) => boolean) | undefined;
  inputValue?: string | undefined;
  defaultInputValue?: string | undefined;
  onInputChange?: ((inputValue: string) => void) | undefined;
  /** Leaves virtual focus empty after the filter value changes. */
  disableAutoFocusFirst?: boolean | undefined;
  /** Restores the wrapped collection's normal focus behavior. */
  disableVirtualFocus?: boolean | undefined;
};

export function Autocomplete({
  children,
  defaultInputValue = "",
  disableAutoFocusFirst = false,
  disableVirtualFocus = false,
  filter,
  inputValue: inputValueProp,
  onInputChange,
}: AutocompleteProps) {
  const generatedId = useId().replace(/:/g, "");
  const defaultCollectionId = `autocomplete-${generatedId}-collection`;
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const pendingAutoFocusValue = useRef<string | null>(null);
  const [inputValue, setInputValueState] = useControllableState({
    value: inputValueProp,
    defaultValue: defaultInputValue,
    onChange: onInputChange,
  });
  const previousInputValue = useRef(inputValue);
  const active = useValueStore("");
  const setActiveId = active.set;
  const schedule = useCollectionBatch();
  // Whether a typed query leaves no item, for AutocompleteEmpty alone to re-render on.
  const empty = useValueStore(false);
  const [collectionId, setCollectionId] = useState<string>();
  const [collectionVersion, setCollectionVersion] = useState(0);

  const attachedCollection = useRef<Collection | null>(null);
  // Identity matters: collections attach from an effect that depends on this
  // function, so a new function per render (after a compiler bailout) would
  // re-attach and bump the version forever.
  const attachCollection = useCallback(
    (collection: Collection) => {
      attachedCollection.current = collection;
      const bump = () => setCollectionVersion((version) => version + 1);
      const unsubscribe = collection.subscribe(() => schedule(bump));
      bump();
      return () => {
        unsubscribe();
        if (attachedCollection.current === collection) attachedCollection.current = null;
        schedule(bump);
      };
    },
    [schedule],
  );
  const clearActive = () => setActiveId("");

  const setInputValue = (nextInputValue: string, inputType?: string) => {
    const resolvedInputType =
      inputType ||
      (nextInputValue.length > inputValue.length ? "insertText" : "deleteContentBackward");
    const typedForward =
      resolvedInputType === "insertText" ||
      resolvedInputType === "insertCompositionText" ||
      resolvedInputType === "insertFromComposition";
    pendingAutoFocusValue.current = typedForward ? nextInputValue : null;
    clearActive();
    setInputValueState(nextInputValue);
  };

  const handleInputKeyDown: AutocompleteContextValue["handleInputKeyDown"] = (event) => {
    if (disableVirtualFocus || isComposingKey(event)) return;
    if (
      event.key === "ArrowLeft" ||
      event.key === "ArrowRight" ||
      event.key === "Home" ||
      event.key === "End"
    ) {
      pendingAutoFocusValue.current = null;
      clearActive();
      return;
    }
    if (event.key === "Escape" || event.key === "Tab") {
      pendingAutoFocusValue.current = null;
      clearActive();
      return;
    }
    const activeId = active.get();
    if (event.key === "Enter" && activeId) {
      const activeItem = attachedCollection.current?.items().find((item) => item.id === activeId);
      if (!activeItem?.element) {
        pendingAutoFocusValue.current = null;
        clearActive();
        return;
      }
      event.preventDefault();
      activeItem.element.click();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    const collection = attachedCollection.current;
    const items = collection?.items() ?? [];
    const current = items.find((item) => (item.id ?? item.key) === activeId);
    const key = getRovingFocusTarget(items, current?.key, event.key, {
      orientation: "vertical",
      isVisible: visible,
    });
    const nextItem = key === undefined ? undefined : collection?.get(key);
    if (!nextItem?.element) {
      pendingAutoFocusValue.current = null;
      clearActive();
      return;
    }
    event.preventDefault();
    setActiveId(nextItem.id ?? nextItem.key);
    nextItem.element.scrollIntoView?.({ block: "nearest" });
  };

  useLayoutEffect(() => {
    if (disableVirtualFocus || disableAutoFocusFirst) {
      active.set("");
      pendingAutoFocusValue.current = null;
      previousInputValue.current = inputValue;
      return;
    }
    const inputChanged = previousInputValue.current !== inputValue;
    previousInputValue.current = inputValue;
    if (pendingAutoFocusValue.current !== inputValue) {
      if (inputChanged) active.set("");
      return;
    }
    const firstItem = attachedCollection.current
      ?.items()
      .find((item) => !item.disabled && visible(item));
    if (!firstItem) {
      active.set("");
      return;
    }
    pendingAutoFocusValue.current = null;
    active.set(firstItem.id ?? firstItem.key);
  }, [active, collectionVersion, disableAutoFocusFirst, disableVirtualFocus, inputValue]);

  useLayoutEffect(() => {
    const activeId = active.get();
    if (!activeId) return;
    if (
      !attachedCollection.current
        ?.items()
        .some((item) => (item.id ?? item.key) === activeId && !item.disabled && visible(item))
    )
      clearActive();
  });

  useLayoutEffect(() => {
    const collection = attachedCollection.current;
    empty.set(inputValue !== "" && collection !== null && collection.items().length === 0);
  }, [collectionVersion, empty, inputValue]);

  const context = {
    empty,
    active,
    attachCollection,
    collectionId,
    defaultCollectionId,
    disableVirtualFocus,
    inputRef,
    inputValue,
    clearActive,
    handleInputKeyDown,
    setCollectionId,
    setActiveId,
    setInputValue,
  };

  // When the app supplies filtered results, typing only changes the input.
  // Keep the option context independent of that input until a filter needs it.
  const query = filter ? inputValue : "";
  const options = {
    active,
    disableVirtualFocus,
    setActiveId,
    query,
    isItemVisible(textValue: string) {
      return filter ? filter(textValue, query) : true;
    },
  };
  return (
    <AutocompleteContext value={context}>
      <AutocompleteOptionContext value={options}>{children}</AutocompleteOptionContext>
    </AutocompleteContext>
  );
}
