import { useSelected } from "../internal/selection.js";
import { useStoreMatch } from "../internal/value-store.js";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { useCollectedLabel, useIsCollectionPass } from "../internal/collection-pass.js";
import { staticItemText } from "../internal/item-label.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useComboboxOptions } from "./combobox-shared.js";

function ComboboxOptionPart({
  as,
  value,
  id: idProp,
  disabled,
  textValue,
  children,
  onClick,
  ref,
  ...props
}: ComboboxOptionProps) {
  const combo = useComboboxOptions("ComboboxOption");
  const { activeKey, selection, listBoxId, collection, popover, setActiveKey, setSelectedKey } =
    combo;
  const element = useRef<HTMLDivElement | null>(null);
  const generatedId = useId().replace(/:/g, "");
  const id = idProp ?? `${listBoxId}-option-${generatedId}`;
  // Filtering happens during render, before the element exists, so crawled
  // text is cached in state and survives the option being filtered out.
  const [crawled, setCrawled] = useState("");
  let label = textValue;
  if (label === undefined && typeof children === "string") label = children;
  if (label === undefined && crawled) label = crawled;
  if (label === undefined) label = props["aria-label"] ?? value;
  const resolvedDisabled = Boolean(disabled || combo.disabled);
  const visible = combo.isItemVisible(label);
  useLayoutEffect(() => {
    if (textValue !== undefined || typeof children === "string") return;
    const text = element.current?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (text && text !== crawled) setCrawled(text);
  });
  // Runs every render; the collection ignores unchanged registrations.
  useLayoutEffect(() => {
    if (!visible) {
      collection.unregister(value);
      return;
    }
    collection.register({
      key: value,
      id,
      textValue: label,
      disabled: resolvedDisabled,
      element: element.current,
    });
  });
  useLayoutEffect(() => {
    return () => {
      collection.unregister(value);
    };
  }, [collection, value]);
  useLayoutEffect(() => {
    if (!visible && activeKey.get() === value) setActiveKey("");
  }, [activeKey, setActiveKey, value, visible]);
  const activeMatch = useStoreMatch(activeKey, value);
  const active = activeMatch && !resolvedDisabled;
  const selected = useSelected(selection, value);
  const composedRef = useComposedRefs(element, ref);
  if (!visible) return null;

  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="combobox-option"
      {...props}
      ref={composedRef}
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={resolvedDisabled || undefined}
      data-disabled={dataAttr(resolvedDisabled)}
      data-active={dataAttr(active)}
      data-selected={dataAttr(selected)}
      data-value={value}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented && !resolvedDisabled) {
          setSelectedKey(value);
          popover.requestClose();
        }
      }}
    >
      {children}
    </Part>
  );
}

export type ComboboxOptionProps = ComponentProps<"div"> &
  AsProp & {
    value: string;
    disabled?: boolean | undefined;
    /** Overrides the text crawled from children for filtering and typeahead. */
    textValue?: string | undefined;
  };

export function ComboboxOption(props: ComboboxOptionProps) {
  // Inside a collection pass the option only records its label for the control's closed state.
  if (useIsCollectionPass()) return <CollectedComboboxOption {...props} />;
  return <ComboboxOptionPart {...props} />;
}

function CollectedComboboxOption({
  value,
  textValue,
  children,
  "aria-label": ariaLabel,
}: ComboboxOptionProps) {
  const { seed } = useComboboxOptions("ComboboxOption");
  const text = staticItemText(children).replace(/\s+/g, " ").trim();
  useCollectedLabel(seed, value, textValue ?? (text || ariaLabel));
  return null;
}
