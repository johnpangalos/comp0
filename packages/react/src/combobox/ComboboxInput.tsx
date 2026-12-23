import {
  useSyncExternalStore,
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { dataAttr, useCollectionNavigation, useComposedRefs } from "@comp0/core";
import { describedBy, useFieldContext } from "../field/field-shared.js";
import { isComposingKey } from "../internal/ime.js";
import { useSeededLabel } from "../internal/collection-pass.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { triggerAnchorStyle } from "../internal/overlay/index.js";
import { useComboboxContext } from "./combobox-shared.js";

export type ComboboxInputProps = Omit<ComponentProps<"input">, "value" | "defaultValue"> & AsProp;

export function ComboboxInput({
  as,
  onChange,
  onKeyDown,
  ref,
  style,
  ...props
}: ComboboxInputProps) {
  const combobox = useComboboxContext("ComboboxInput");
  const { collection, popover } = combobox;
  const activeKey = useSyncExternalStore(
    combobox.activeKey.subscribe,
    combobox.activeKey.get,
    combobox.activeKey.get,
  );
  const seeded = useSeededLabel(
    combobox.seed,
    combobox.inputValue ? undefined : combobox.selectedKey,
  );
  const displayValue = seeded ?? combobox.displayValue;
  const field = useFieldContext();
  const navigate = useCollectionNavigation();
  const composedRef = useComposedRefs(ref, popover.setTriggerElement, combobox.inputRef);
  const disabled = Boolean(props.disabled || combobox.disabled);
  const required = Boolean(props.required || combobox.required);
  const invalid =
    props["aria-invalid"] === true || props["aria-invalid"] === "true" || Boolean(combobox.invalid);
  const description = describedBy(field, props["aria-describedby"]);
  const activeId = useSyncExternalStore(
    collection.subscribe,
    () => {
      if (!popover.open) return undefined;
      const active = collection.get(activeKey);
      return active?.disabled ? undefined : active?.id;
    },
    () => undefined,
  );
  const activeDescendant = popover.open ? (props["aria-activedescendant"] ?? activeId) : undefined;
  const Part = partElement(as, "input");
  return (
    <Part
      data-comp0="combobox-input"
      // With options inside a Suspense boundary the server can know the selected label before the
      // client does; the option registers right after and the input shows it again.
      suppressHydrationWarning
      {...props}
      ref={composedRef}
      id={props.id ?? combobox.inputId}
      role={props.role ?? "combobox"}
      style={triggerAnchorStyle(combobox.inputId, style)}
      value={displayValue}
      form={props.form ?? combobox.form}
      disabled={disabled}
      required={required}
      aria-activedescendant={activeDescendant}
      aria-autocomplete={props["aria-autocomplete"] ?? "list"}
      aria-controls={props["aria-controls"] ?? combobox.listBoxId}
      aria-describedby={description || undefined}
      aria-expanded={popover.open}
      aria-haspopup={props["aria-haspopup"] ?? "listbox"}
      aria-invalid={props["aria-invalid"] ?? (invalid || undefined)}
      data-disabled={dataAttr(disabled)}
      data-invalid={dataAttr(invalid)}
      data-open={dataAttr(popover.open)}
      data-required={dataAttr(required)}
      data-value={displayValue || undefined}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        onChange?.(event);
        if (event.defaultPrevented) return;
        combobox.setActiveKey("");
        combobox.setSelectedKey("");
        combobox.setInputValue(event.currentTarget.value);
        popover.setOpen(true);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || isComposingKey(event)) return;
        if (event.key === "Tab") {
          // Dismiss suggestions without committing an option or preventing native Tab traversal.
          if (popover.open) popover.setOpen(false);
          return;
        }
        if (event.key === "Enter") {
          const active = collection.get(activeKey);
          if (!active || active.disabled) return;
          event.preventDefault();
          combobox.setSelectedKey(active.key);
          popover.setOpen(false);
          return;
        }
        if (event.key === "Escape") {
          if (!popover.open) return;
          event.preventDefault();
          popover.setOpen(false);
          return;
        }
        // Return virtual focus to the input without intercepting caret movement.
        if (["Home", "End", "ArrowLeft", "ArrowRight"].includes(event.key)) {
          combobox.setActiveKey("");
          return;
        }
        // Modified arrows belong to native text editing too.
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const next = navigate(event.key, collection.items(), activeKey || undefined, {
          orientation: "vertical",
          typeahead: false,
        });
        if (!next) return;
        event.preventDefault();
        popover.setOpen(true);
        combobox.setActiveKey(next);
        collection.get(next)?.element?.scrollIntoView?.({ block: "nearest" });
      }}
    />
  );
}
