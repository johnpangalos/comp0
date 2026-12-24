import { useSelected } from "../internal/selection.js";
import {
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
  type MouseEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import {
  useCollectedItem,
  useIsCollectionPass,
  useRenderOrderSeed,
} from "../internal/collection-pass.js";
import { useFocusHandoff } from "../internal/focus-handoff.js";
import { useHydrationRepair } from "../internal/hydration-repair.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { resolveItemLabel } from "../internal/item-label.js";
import { focusableWithin } from "../internal/focusable.js";
import { useIsTabStop } from "../internal/tab-stop.js";
import { rowCell } from "../grid-list/grid-list-shared.js";
import { useOptionalTagGroupContext, useTagListContext } from "./tag-shared.js";

function TagPart({
  as,
  id: idProp,
  value,
  disabled,
  textValue,
  children,
  onClick,
  onFocus,
  onBlur,
  ref,
  ...props
}: TagProps) {
  const group = useOptionalTagGroupContext();
  const list = useTagListContext("Tag");
  const generatedId = useId().replace(/:/g, "");
  const id = idProp ?? `tag-${generatedId}`;
  const resolvedDisabled = Boolean(disabled);
  const selected = useSelected(group?.selectionEnabled ? group.selection : undefined, value);
  useRenderOrderSeed(list.seed, value, resolvedDisabled);
  const isTabStop = useIsTabStop(list.tabStops, value);
  const ariaLabel = props["aria-label"];
  const rowRef = useRef<HTMLElement | null>(null);
  let tabIndex: number | undefined = -1;
  if (resolvedDisabled) tabIndex = undefined;
  else if (isTabStop) tabIndex = 0;
  // The stop depends on the whole collection, which the server can see in another order.
  useHydrationRepair(
    rowRef,
    { tabindex: tabIndex === undefined ? undefined : String(tabIndex) },
    () => {
      if (!resolvedDisabled) list.setFocusedKey(value);
    },
  );

  // Registration reads the two functions, not the whole context: "moves the tag stop in one
  // commit without re-registering tags" in tab-stop.composition.test.tsx keeps it that way.
  const { register, unregister } = list;
  const registerTag = (element: HTMLElement | null) => {
    if (!element) return;
    register({
      key: value,
      id,
      textValue: resolveItemLabel({ textValue, children, element, ariaLabel, fallback: value }),
      element,
      disabled: resolvedDisabled,
    });
    return () => unregister(value, element);
  };
  const composedRef = useComposedRefs(registerTag, rowRef, ref);

  // A remove control of the consumer's can take the tag away while focus is in it. Focus
  // then moves to where the tab stop falls back: the first enabled tag, else the list.
  const listRef = useRef<HTMLElement | null>(null);
  const handoff = useFocusHandoff(() => {
    const first = group?.collection.items().find((tag) => !tag.disabled);
    (first?.element ?? listRef.current)?.focus();
  });

  // Controls inside a tag (like a remove button) are reachable by pointer
  // and by Delete on the tag, never by Tab, so the group stays one tab stop.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    for (const element of focusableWithin(row)) element.tabIndex = -1;
    register({
      key: value,
      id,
      textValue: resolveItemLabel({
        textValue,
        children,
        element: row,
        ariaLabel,
        fallback: value,
      }),
      element: row,
      disabled: resolvedDisabled,
    });
  });

  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="tag"
      {...props}
      ref={composedRef}
      id={id}
      role="row"
      tabIndex={tabIndex}
      aria-selected={group?.selectionEnabled ? selected : undefined}
      aria-disabled={resolvedDisabled || undefined}
      data-selected={dataAttr(selected)}
      data-disabled={dataAttr(resolvedDisabled)}
      data-value={value}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        handoff.onFocus(event);
        listRef.current = event.currentTarget.closest<HTMLElement>("[data-comp0=tag-list]");
        // Covers focus that no key handler moved: a click, a remove control inside the tag, or
        // TagPickerInput sending focus to the last tag.
        if (!event.defaultPrevented && !resolvedDisabled) list.setFocusedKey(value);
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        handoff.onBlur(event);
      }}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        if (resolvedDisabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
        if (event.defaultPrevented) return;
        const target = event.target instanceof HTMLElement ? event.target : null;
        if (target && focusableWithin(event.currentTarget).some((el) => el.contains(target)))
          return;
        list.setFocusedKey(value);
        if (group?.selectionEnabled) group.toggle(value);
      }}
    >
      {rowCell(as, children, "tag-cell")}
    </Part>
  );
}

export type TagProps = Omit<ComponentProps<"div">, "id"> &
  AsProp & {
    /** This tag's identity. */
    value: string;
    id?: string | undefined;
    disabled?: boolean | undefined;
    /** Overrides the text crawled from children for typeahead. */
    textValue?: string | undefined;
  };

export function Tag(props: TagProps) {
  // Inside a collection pass the tag only records itself, so the real tags know the whole
  // collection before they render.
  const list = useTagListContext("Tag");
  const collecting = useIsCollectionPass();
  useCollectedItem(list.seed, props.value, props.disabled);
  if (collecting) return null;
  return <TagPart {...props} />;
}
