import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { dataAttr, useControllableState, useEventCallback } from "@comp0/core";
import { Autocomplete, type AutocompleteProps } from "../autocomplete/Autocomplete.js";
import { useFormReset } from "../internal/form-control-state.js";
import { mayMoveFocus, useBusy } from "../internal/busy.js";
import { FormValue } from "../internal/form-value.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useSelectionState } from "../internal/selection.js";
import { createValueStore, useStoreSelector, type ValueStore } from "../internal/value-store.js";
import { TagGroup } from "../tag-group/TagGroup.js";
import { TagPickerContext } from "./tag-picker-shared.js";
import { VisuallyHidden } from "../visually-hidden/VisuallyHidden.js";

function TagPickerAnnouncement({ announcement }: { announcement: ValueStore<string> }) {
  const message = useStoreSelector(announcement, (value) => value);
  return (
    <VisuallyHidden aria-live="polite" aria-atomic="true">
      {message}
    </VisuallyHidden>
  );
}

function uniqueValues(values: string[], prop: "value" | "defaultValue") {
  const encountered = new Set<string>();
  for (const value of values) {
    if (encountered.has(value)) {
      throw new Error(
        `TagPicker ${prop} contains duplicate value "${value}". Tag values must be unique.`,
      );
    }
    encountered.add(value);
  }
  return encountered;
}

/** The picker's current state and actions, passed to function children. */
export type TagPickerState<T extends string = string> = {
  value: T[];
  inputValue: string;
  add: (value: T) => void;
  remove: (value: T) => void;
};

export type TagPickerProps<T extends string = string> = Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "onChange"
> &
  AsProp & {
    /** Function children receive the picker state, so custom parts can add or remove values. */
    children?: ReactNode | ((state: TagPickerState<T>) => ReactNode) | undefined;
    value?: T[] | undefined;
    defaultValue?: NoInfer<T>[] | undefined;
    onChange?: ((value: T[]) => void) | undefined;
    inputValue?: string | undefined;
    defaultInputValue?: string | undefined;
    onInputChange?: ((inputValue: string) => void) | undefined;
    filter?: AutocompleteProps["filter"];
    disableAutoFocusFirst?: boolean | undefined;
    disableVirtualFocus?: boolean | undefined;
    name?: string | undefined;
    form?: string | undefined;
    disabled?: boolean | undefined;
  };

export function TagPicker<T extends string = string>({
  as,
  children,
  value,
  defaultValue,
  onChange,
  inputValue,
  defaultInputValue,
  onInputChange,
  filter,
  disableAutoFocusFirst,
  disableVirtualFocus,
  name,
  form,
  disabled,
  ref,
  ...props
}: TagPickerProps<T>) {
  const initialValue = defaultValue ?? [];
  const inputRef = useRef<HTMLInputElement>(null);
  // Only actions read labels. Keep names after unmount without copying all
  // earlier entries or re-rendering the picker when results arrive.
  const [optionLabels] = useState(() => new Map<string, string>());
  const [announcement] = useState(() => createValueStore(""));
  // Add/remove actions reach function children, so they must not touch the input ref themselves; they ask for focus here instead.
  const [pendingAction, setPendingAction] = useState<{
    kind: "add" | "remove";
    value: string;
    label: string;
    query: string;
  } | null>(null);
  const {
    value: selectedValues,
    change: setSelected,
    state: selectedState,
    selection,
  } = useSelectionState<string[]>({
    value,
    defaultValue: initialValue,
    onChange: onChange as ((value: string[]) => void) | undefined,
  });
  // Share the duplicate check's index with every option, including controlled updates.
  const selected = uniqueValues(selectedValues, value === undefined ? "defaultValue" : "value");
  if (defaultValue && defaultValue !== selectedValues) uniqueValues(defaultValue, "defaultValue");
  const [queryValue, setQuery, queryState] = useControllableState({
    value: inputValue,
    defaultValue: defaultInputValue ?? "",
    onChange: onInputChange,
  });
  const resolvedDisabled = Boolean(disabled);
  const busy = useBusy();

  const registerOptionLabel = (tagValue: string, label: string) => {
    optionLabels.set(tagValue, label);
  };

  const labelFor = (tagValue: string) => optionLabels.get(tagValue) ?? tagValue;

  const addOption = (tagValue: string, label: string) => {
    if (resolvedDisabled) return;
    if (selected.has(tagValue)) {
      announcement.set(`${label} is already selected.`);
      return;
    }
    registerOptionLabel(tagValue, label);
    setPendingAction({
      kind: "add",
      value: tagValue,
      label,
      query: queryValue,
    });
    announcement.set("");
    setSelected([...selectedValues, tagValue]);
  };

  const selectOption = useEventCallback(addOption);
  const add = (tagValue: string) => addOption(tagValue, labelFor(tagValue));

  const remove = (tagValue: string) => {
    if (resolvedDisabled || !selected.has(tagValue)) return;
    setPendingAction({
      kind: "remove",
      value: tagValue,
      label: labelFor(tagValue),
      query: queryValue,
    });
    announcement.set("");
    setSelected(selectedValues.filter((value) => value !== tagValue));
  };

  useLayoutEffect(() => {
    if (!pendingAction) return;
    const included = selected.has(pendingAction.value);
    const input = inputRef.current;
    const active = input?.ownerDocument.activeElement ?? null;
    const mayRestore =
      input &&
      mayMoveFocus(busy) &&
      (active === input.ownerDocument.body ||
        input.closest('[data-comp0="tag-picker"]')?.contains(active));
    if (pendingAction.kind === "add") {
      if (!included) return;
      if (queryValue === pendingAction.query) setQuery("");
      announcement.set(`Added ${pendingAction.label}.`);
      if (mayRestore) input.focus();
    } else {
      if (included) return;
      announcement.set(`Removed ${pendingAction.label}.`);
      if (selectedValues.length === 0 && mayRestore) input.focus();
    }
    setPendingAction(null);
  }, [announcement, pendingAction, selected, selectedValues, setQuery, queryValue, busy]);

  useFormReset({
    controlRef: inputRef,
    form,
    state: selectedState,
    readValue: () => selectedValues,
  });
  useFormReset({
    controlRef: inputRef,
    form,
    state: queryState,
    readValue: () => inputRef.current?.value ?? "",
  });

  const state = {
    value: selectedValues,
    inputValue: queryValue,
    add,
    remove,
  };
  const content =
    typeof children === "function" ? children(state as unknown as TagPickerState<T>) : children;

  const Part = partElement(as, "div");
  return (
    <TagGroup onRemove={remove}>
      <Autocomplete
        inputValue={queryValue}
        onInputChange={setQuery}
        filter={filter}
        disableAutoFocusFirst={disableAutoFocusFirst}
        disableVirtualFocus={disableVirtualFocus}
      >
        <TagPickerContext
          value={{
            selection,
            disabled: resolvedDisabled,
            form,
            inputRef,
            addOption: selectOption,
            registerOptionLabel,
          }}
        >
          <Part
            {...props}
            ref={ref}
            aria-disabled={props["aria-disabled"] ?? (resolvedDisabled || undefined)}
            data-disabled={dataAttr(resolvedDisabled)}
            data-empty={dataAttr(selectedValues.length === 0)}
            data-comp0="tag-picker"
          >
            <>
              <FormValue
                name={name}
                form={form}
                value={selectedValues}
                disabled={resolvedDisabled}
              />
              {content}
              <TagPickerAnnouncement announcement={announcement} />
            </>
          </Part>
        </TagPickerContext>
      </Autocomplete>
    </TagGroup>
  );
}
