import { useOptionalStoreMatch } from "../internal/value-store.js";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { useWarnOnce } from "../internal/dev.js";
import { disabledProps } from "../internal/disabled.js";
import { resolveItemLabel } from "../internal/item-label.js";
import {
  resolveAutocompleteItemText,
  useAutocompleteOptionContext,
  type AutocompleteOptionContextValue,
} from "../autocomplete/autocomplete-shared.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useMenuListContext } from "./menu-shared.js";

type MenuItemPartProps = {
  item: MenuItemProps;
  renderedText: ReturnType<typeof resolveAutocompleteItemText>;
  virtualFocus: AutocompleteOptionContextValue["active"] | undefined;
  inAutocomplete: boolean;
  filter: AutocompleteOptionContextValue | undefined;
  matches: boolean;
};

function MenuItemPart({
  item,
  renderedText,
  virtualFocus,
  inAutocomplete,
  filter,
  matches,
}: MenuItemPartProps) {
  const {
    as,
    id: idProp,
    value: valueProp,
    disabled,
    textValue,
    children,
    onClick,
    onKeyDown,
    onPointerDown,
    onPointerEnter,
    ref,
    ...props
  } = item;
  const warn = useWarnOnce();
  const menu = useMenuListContext("MenuItem");
  const { collection } = menu;
  const generatedId = useId().replace(/:/g, "");
  // The id prop is only ever the DOM id; the item key is value alone so the
  // two concepts cannot silently stand in for each other.
  const value = valueProp ?? generatedId;
  const id = idProp ?? `menu-item-${generatedId}`;
  const resolvedDisabled = Boolean(disabled);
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
      `MenuItem:unreadable-text:${value}`,
      `MenuItem with value "${value}" requires textValue when Autocomplete filters child content that cannot be read before render. It is filtered by its aria-label or value instead.`,
    );
  }
  const visible = filter ? filter.isItemVisible(label) : matches;
  const active = useOptionalStoreMatch(virtualFocus, id);
  const itemRef = useComposedRefs(ref, elementRef);

  // Re-register after every render so crawled labels follow content changes.
  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!visible || !element) {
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
  }, [collection, value]);

  if (!visible) return null;

  const disabledAttributes = disabledProps<HTMLDivElement>(resolvedDisabled, {
    native: false,
    onClick(event) {
      onClick?.(event);
      if (!event.defaultPrevented) menu.close();
    },
    onKeyDown(event) {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.currentTarget.click();
    },
  });

  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="menu-item"
      {...props}
      ref={itemRef}
      id={id}
      role={props.role ?? "menuitem"}
      tabIndex={inAutocomplete && resolvedDisabled ? undefined : -1}
      data-active={dataAttr(active)}
      data-value={value}
      onPointerEnter={(event: PointerEvent<HTMLDivElement>) => {
        onPointerEnter?.(event);
        if (event.defaultPrevented || resolvedDisabled) return;
        if (virtualFocus) {
          virtualFocus.set(id);
          return;
        }
        // Hover follows focus in menus, which also lets an open sibling
        // submenu notice it lost focus and close.
        event.currentTarget.focus();
      }}
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented && virtualFocus && event.pointerType !== "touch") {
          event.preventDefault();
        }
      }}
      {...disabledAttributes}
    >
      {children}
    </Part>
  );
}

export type MenuItemProps = Omit<ComponentProps<"div">, "id"> &
  AsProp & {
    /** Identity within the menu; generated when omitted since items are commands. */
    value?: string | undefined;
    id?: string | undefined;
    disabled?: boolean | undefined;
    /** Overrides the text crawled from children for typeahead. */
    textValue?: string | undefined;
  };

export function MenuItem(props: MenuItemProps) {
  const autocomplete = useAutocompleteOptionContext();
  const { value, textValue, children } = props;
  const renderedText = resolveAutocompleteItemText(children);
  // Only a label that can change after a DOM crawl needs the query inside
  // the part. Otherwise pass the match so unchanged items skip their effects.
  const needsCrawl =
    textValue === undefined && (typeof children !== "string" || children !== renderedText.text);
  let filter: AutocompleteOptionContextValue | undefined;
  let matches = true;
  if (autocomplete) {
    if (needsCrawl) filter = autocomplete;
    else {
      matches = autocomplete.isItemVisible(
        textValue ?? renderedText.text ?? props["aria-label"] ?? value ?? "",
      );
    }
  }
  const virtualFocus = autocomplete?.disableVirtualFocus ? undefined : autocomplete?.active;
  return (
    <MenuItemPart
      item={props}
      renderedText={renderedText}
      virtualFocus={virtualFocus}
      inAutocomplete={autocomplete !== null}
      filter={filter}
      matches={matches}
    />
  );
}
