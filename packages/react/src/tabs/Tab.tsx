import { useStoreSelector } from "../internal/value-store.js";
import { useRef, type ComponentProps } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import {
  useCollectedItem,
  useIsCollectionPass,
  useRenderOrderSeed,
} from "../internal/collection-pass.js";
import { disabledProps } from "../internal/disabled.js";
import { useHydrationRepair } from "../internal/hydration-repair.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useIsTabStop } from "../internal/tab-stop.js";
import { tabPairIds, useTabsContext } from "./tabs-shared.js";

function TabPart({ as, value, disabled, onClick, ref, ...props }: TabProps) {
  const tabs = useTabsContext("Tab");
  const resolvedDisabled = Boolean(disabled);
  const isNativeButton = as === undefined || as === "button";
  const selected = useStoreSelector(tabs.selection, (item) => item.value === value);
  const { tabId, panelId } = tabPairIds(tabs.baseId, value);
  // Read the stable registry outside the ref callback: depending on the whole context would
  // re-register every tab whenever the stop moves, and each registration notifies the store.
  const { collection } = tabs;
  useRenderOrderSeed(tabs.seed, value, resolvedDisabled);
  const isTabStop = useIsTabStop(tabs.tabStops, value, tabs.selection);
  const tabIndex = isTabStop && !resolvedDisabled ? 0 : -1;
  const elementRef = useRef<HTMLButtonElement | null>(null);
  // The stop depends on the whole collection, which the server can see in another order.
  useHydrationRepair(elementRef, { tabindex: String(tabIndex) }, () => {
    if (!resolvedDisabled) tabs.setFocusedKey(value);
  });
  const tabRef = useComposedRefs(ref, elementRef, (element: HTMLButtonElement | null) => {
    if (!element) return;
    collection.register({
      key: value,
      id: tabId,
      textValue: element.textContent?.trim() || value,
      disabled: resolvedDisabled,
      element,
    });
    // Guarded by element: when React reuses this element for another value, the stale cleanup
    // must not remove the registration a sibling just made under this key.
    return () => {
      collection.unregister(value, element);
    };
  });
  const disabledAttributes = disabledProps<HTMLButtonElement>(resolvedDisabled, {
    native: isNativeButton,
    onClick(event) {
      onClick?.(event);
      if (!event.defaultPrevented) tabs.setSelectedKey(value);
    },
    onKeyDown: props.onKeyDown,
  });

  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="tab"
      {...props}
      ref={tabRef}
      id={tabId}
      type={isNativeButton ? (props.type ?? "button") : undefined}
      role="tab"
      tabIndex={tabIndex}
      aria-selected={selected}
      aria-controls={panelId}
      data-selected={dataAttr(selected)}
      {...disabledAttributes}
    />
  );
}

export type TabProps = Omit<ComponentProps<"button">, "id" | "value"> &
  AsProp & {
    /** Identity that pairs this tab with its panel through the root's value. */
    value: string;
  };

export function Tab(props: TabProps) {
  // Inside TabList's collection pass the tab only records itself, so the real tabs know the
  // whole collection before they render.
  const tabs = useTabsContext("Tab");
  const collecting = useIsCollectionPass();
  useCollectedItem(tabs.seed, props.value, props.disabled);
  if (collecting) return null;
  return <TabPart {...props} />;
}
