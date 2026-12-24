import { useStoreMatch, useStoreSelector, type ValueStore } from "../internal/value-store.js";
import {
  useId,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { composeRefs, dataAttr, useCollectionNavigation } from "@comp0/core";
import { writingDirection } from "../internal/writing-direction.js";
import { useChartInteraction } from "./chart-interaction-context.js";
import { useChartNavigation } from "./chart-navigation.js";
import { type ChartValueDetails } from "./chart-value-details.js";

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Each SVG group is an individually named graphic within the chart. */

export type ChartValueProps = Omit<
  ComponentProps<"g">,
  "aria-label" | "children" | "role" | "tabIndex"
> & {
  children: ReactNode;
  details: ChartValueDetails;
  fallbackSlot: string;
};

/** The focusable, hoverable SVG group every chart mark is built on. */
export function ChartValue({
  children,
  details,
  fallbackSlot,
  id,
  onBlur,
  onFocus,
  onKeyDown,
  onPointerEnter,
  onPointerLeave,
  ref,
  style,
  ...props
}: ChartValueProps) {
  const generatedId = useId();
  const interaction = useChartInteraction("ChartValue");
  const navigation = useChartNavigation("ChartValue");
  const active = useStoreMatch(interaction.activeKey, generatedId);
  const itemIndex = details.index;
  const tabStopSubscribe = (listener: () => void) =>
    itemIndex === 0
      ? navigation.tabStopIndex.subscribe(listener)
      : navigation.tabStopIndex.subscribeValue(itemIndex, listener);
  const tabStopRead = () => {
    const index = navigation.tabStopIndex.get();
    if (index >= navigation.count) return itemIndex === 0;
    return itemIndex === index;
  };
  const tabStop = useSyncExternalStore(tabStopSubscribe, tabStopRead, tabStopRead);
  const valueId = id ?? generatedId;

  const navigate = useCollectionNavigation();
  const { collection } = navigation;

  const moveFocus = (event: KeyboardEvent<SVGGElement>) => {
    const items = collection.items();
    const currentIndex =
      items[details.index]?.key === generatedId
        ? details.index
        : items.findIndex((item) => item.key === generatedId);
    if (currentIndex === -1) return;
    const customTargetIndex = navigation.getTargetIndex?.(currentIndex, event.key);
    if (customTargetIndex !== undefined) {
      event.preventDefault();
      items[customTargetIndex]?.element?.focus();
      return;
    }
    const targetKey = navigate(event.key, items, generatedId, {
      orientation: navigation.orientation,
      dir: writingDirection(event.currentTarget),
      loop: navigation.loop,
      typeahead: false,
    });
    if (targetKey === undefined) return;
    event.preventDefault();
    collection.get(targetKey)?.element?.focus();
  };
  const markRef = (element: SVGGElement | null) => {
    collection.register({
      key: generatedId,
      id: valueId,
      textValue: details.label,
      element,
    });
    composeRefs(ref)(element);
  };
  return (
    <>
      <g
        data-comp0={fallbackSlot}
        {...props}
        ref={markRef}
        id={valueId}
        role="img"
        tabIndex={tabStop ? 0 : -1}
        aria-label={details.label}
        style={style}
        data-active={dataAttr(active)}
        onFocus={(event) => {
          onFocus?.(event);
          if (event.defaultPrevented) return;
          navigation.tabStopIndex.set(details.index);
          interaction.setFocused({ key: generatedId, details, element: event.currentTarget });
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (!event.defaultPrevented) interaction.clearFocused(generatedId);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented) moveFocus(event);
        }}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          if (!event.defaultPrevented) {
            const point = { x: event.clientX, y: event.clientY };
            interaction.setHovered(
              { key: generatedId, details, element: event.currentTarget },
              point,
            );
          }
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          if (event.defaultPrevented) return;
          const point = { x: event.clientX, y: event.clientY };
          interaction.scheduleHoverClear(generatedId, point);
        }}
      >
        {children}
      </g>
      {active && (
        <ActiveChartOverlay
          overlayElement={navigation.overlayElement}
          fallbackSlot={fallbackSlot}
          valueId={valueId}
        />
      )}
    </>
  );
}

function ActiveChartOverlay({
  overlayElement,
  fallbackSlot,
  valueId,
}: {
  overlayElement: ValueStore<SVGGElement | null>;
  fallbackSlot: string;
  valueId: string;
}) {
  const element = useStoreSelector(overlayElement, (value) => value);
  if (!element) return null;
  return createPortal(
    <g aria-hidden="true" pointerEvents="none" data-active="" data-comp0={`${fallbackSlot}-active`}>
      {/* The SVG instance inherits the mark’s tab stop unless explicitly excluded. */}
      <use href={`#${valueId}`} tabIndex={-1} />
    </g>,
    element,
  );
}
