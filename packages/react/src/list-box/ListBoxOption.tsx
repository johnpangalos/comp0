import { useIsItemSelected } from "../internal/multiple-selection.js";
import { useOptionalStoreSelector } from "../internal/value-store.js";
import {
  Fragment,
  isValidElement,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import {
  useCollectedItem,
  useIsCollectionPass,
  useRenderOrderSeed,
} from "../internal/collection-pass.js";
import { useHydrationRepair } from "../internal/hydration-repair.js";
import { useWarnOnce } from "../internal/dev.js";
import { resolveItemLabel } from "../internal/item-label.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useIsTabStop } from "../internal/tab-stop.js";
import {
  resolveAutocompleteItemText,
  useAutocompleteOptionContext,
} from "../autocomplete/autocomplete-shared.js";
import { useListBoxContext } from "./list-box-shared.js";

type OptionContext = NonNullable<ReturnType<typeof useAutocompleteOptionContext>>;

function ListBoxOptionPart({
  option,
  renderedText,
  virtualFocus,
  filter,
  matches,
}: {
  option: ListBoxOptionProps;
  renderedText: ReturnType<typeof resolveAutocompleteItemText>;
  virtualFocus: OptionContext["active"] | undefined;
  filter: OptionContext | undefined;
  matches: boolean;
}) {
  const {
    as,
    id: idProp,
    value,
    disabled,
    textValue,
    children,
    onClick,
    onKeyDown,
    onPointerDown,
    onPointerEnter,
    ref,
    ...props
  } = option;
  const warn = useWarnOnce();
  const listBox = useListBoxContext("ListBoxOption");
  const { collection } = listBox;
  const generatedId = useId().replace(/:/g, "");
  const id = idProp ?? `listbox-option-${generatedId}`;
  const resolvedDisabled = Boolean(disabled);
  const selected = useIsItemSelected(listBox.selection, listBox.selectedValues, value);
  const ariaLabel = props["aria-label"];
  const elementRef = useRef<HTMLDivElement | null>(null);
  const [crawledLabel, setCrawledLabel] = useState("");
  let label = textValue;
  if (label === undefined && crawledLabel) label = crawledLabel;
  if (label === undefined && renderedText.text) label = renderedText.text;
  if (label === undefined) label = ariaLabel ?? value;
  if (
    filter?.query &&
    textValue === undefined &&
    !crawledLabel &&
    !renderedText.text &&
    renderedText.hasElement &&
    !ariaLabel
  ) {
    warn(
      `ListBoxOption:missing-text-value:${value}`,
      `ListBoxOption with value "${value}" requires textValue when Autocomplete filters child content that cannot be read before render. Its value was used as its text.`,
    );
  }
  const visible = filter?.isItemVisible(label) ?? matches;
  // An option the filter hides renders nothing, so it must not be recorded as a stop either.
  useRenderOrderSeed(listBox.seed, value, resolvedDisabled, visible);
  // Subscribing during virtual focus would sort the list after every filtered-out option.
  const isTabStop = useIsTabStop(virtualFocus ? null : listBox.tabStops, value, listBox.selection);
  const activeOption = useOptionalStoreSelector(virtualFocus, (current) => current === id);
  const active = virtualFocus ? activeOption : isTabStop;
  let tabIndex: number | undefined = -1;
  if (resolvedDisabled) tabIndex = undefined;
  else if (isTabStop) tabIndex = 0;

  // The stop depends on the whole collection, which the server can see in another order.
  // With as={Fragment} an inactive option leaves the child's own data-active in place.
  let renderedActive: string | null = active ? "" : null;
  if (!active && as === Fragment && isValidElement<{ "data-active"?: unknown }>(children)) {
    const own = children.props["data-active"];
    // React serializes a boolean or number data attribute, so the repair compares the same text.
    if (typeof own === "string") renderedActive = own;
    else if (typeof own === "boolean" || typeof own === "number") renderedActive = String(own);
  }
  useHydrationRepair(
    elementRef,
    {
      tabindex: tabIndex === undefined ? undefined : String(tabIndex),
      "data-active": renderedActive,
    },
    () => {
      if (!resolvedDisabled) listBox.setFocusedKey(value);
    },
  );

  const itemRef = useComposedRefs(elementRef, ref);

  // Re-register after every render so crawled labels follow content changes; registering an
  // unchanged option is a no-op in the collection.
  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element) {
      collection.unregister(value);
      return;
    }
    const crawled = resolveItemLabel({ textValue, children, element, ariaLabel, fallback: value });
    if (crawled !== label) setCrawledLabel(crawled);
    collection.register({
      key: value,
      id,
      textValue: crawled,
      element,
      disabled: resolvedDisabled,
    });
  });

  useLayoutEffect(() => {
    return () => {
      collection.unregister(value);
    };
    // The cleanup must run only when the option unmounts or changes identity,
    // not whenever its label or the ListBox's callback identity changes.
  }, [collection, value]);

  if (!visible) return null;

  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="list-box-option"
      {...props}
      ref={itemRef}
      id={id}
      role="option"
      tabIndex={tabIndex}
      aria-selected={selected}
      aria-disabled={resolvedDisabled || undefined}
      data-selected={dataAttr(selected)}
      data-active={dataAttr(active)}
      data-disabled={dataAttr(resolvedDisabled)}
      data-value={value}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        if (resolvedDisabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
        if (!event.defaultPrevented) {
          listBox.setFocusedKey(value);
          listBox.setSelectedKey(value);
        }
      }}
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented && virtualFocus && event.pointerType !== "touch")
          event.preventDefault();
      }}
      onPointerEnter={(event: PointerEvent<HTMLDivElement>) => {
        onPointerEnter?.(event);
        if (event.defaultPrevented || resolvedDisabled || !virtualFocus) return;
        virtualFocus.set(id);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || resolvedDisabled) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        listBox.setFocusedKey(value);
        listBox.setSelectedKey(value);
      }}
    >
      {children}
    </Part>
  );
}

export type ListBoxOptionProps = ComponentProps<"div"> &
  AsProp & {
    /** Identity used for selection; unique within the ListBox. */
    value: string;
    disabled?: boolean | undefined;
    /** Overrides the text crawled from children for typeahead and display. */
    textValue?: string | undefined;
  };

export function ListBoxOption(props: ListBoxOptionProps) {
  // Inside a collection pass the option only records itself, so the real options know the
  // whole collection before they render.
  const collecting = useIsCollectionPass();
  const autocomplete = useAutocompleteOptionContext();
  const { value, disabled, textValue, children } = props;
  const renderedText = resolveAutocompleteItemText(children);
  // Only a label that can change after a DOM crawl needs the query inside
  // the part. Otherwise pass the match so unchanged options skip their effects.
  const needsCrawl =
    textValue === undefined && (typeof children !== "string" || children !== renderedText.text);
  let filter: OptionContext | undefined;
  let matches = true;
  if (autocomplete) {
    if (!collecting && needsCrawl) filter = autocomplete;
    else
      matches = autocomplete.isItemVisible(
        textValue ?? renderedText.text ?? props["aria-label"] ?? value,
      );
  }
  if (collecting)
    return <CollectedListBoxOption value={value} disabled={disabled} visible={matches} />;

  // With virtual focus the input holds DOM focus and owns the active option.
  const virtualFocus = autocomplete?.disableVirtualFocus ? undefined : autocomplete?.active;
  return (
    <ListBoxOptionPart
      option={props}
      renderedText={renderedText}
      virtualFocus={virtualFocus}
      filter={filter}
      matches={matches}
    />
  );
}

function CollectedListBoxOption({
  value,
  disabled,
  visible,
}: Pick<ListBoxOptionProps, "value" | "disabled"> & { visible: boolean }) {
  const listBox = useListBoxContext("ListBoxOption");
  useCollectedItem(listBox.seed, value, disabled, visible);
  return null;
}
