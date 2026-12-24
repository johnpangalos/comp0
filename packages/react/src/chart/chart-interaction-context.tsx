import { useEffect, useId, useState, type ReactNode } from "react";
import { createValueStore, useStoreSelector, type ValueStore } from "../internal/value-store.js";
import { createRequiredContext } from "../internal/context.js";
import { type ChartValueDetails } from "./chart-value-details.js";

export type ActiveChartValue = {
  key: string;
  details: ChartValueDetails;
  element: SVGGElement;
};

type Interaction = {
  active: ActiveChartValue | null;
  dismissedKey: string | null;
  hoveredKey: string | null;
};

const empty: Interaction = { active: null, hoveredKey: null, dismissedKey: null };
const outsideChart = createValueStore(empty);

type Point = { x: number; y: number };

/** How long the pointer may rest where it isn't clearly on its way before what is under it wins. */
const restDelay = 300;
/** How long the pointer may be off a mark, over nothing, before its tooltip closes. */
const clearDelay = 150;
/** Slack around the point the pointer left from. */
const slack = 8;

/** Whether `point` lies on the way from around `from` to `to`: the hull of the two boxes. */
function headingTo(point: Point, from: Point, to: DOMRect) {
  let start = 0;
  let end = 1;
  // Each edge is linear in t, so each one narrows the range of t whose box holds the point.
  const keep = (atStart: number, atEnd: number) => {
    if (atStart >= 0 && atEnd >= 0) return;
    if (atStart < 0 && atEnd < 0) end = -1;
    else if (atStart < 0) start = Math.max(start, atStart / (atStart - atEnd));
    else end = Math.min(end, atStart / (atStart - atEnd));
  };
  keep(point.x - (from.x - slack), point.x - to.left);
  keep(from.x + slack - point.x, to.right - point.x);
  keep(point.y - (from.y - slack), point.y - to.top);
  keep(from.y + slack - point.y, to.bottom - point.y);
  return start <= end;
}

function distanceTo(box: DOMRect, point: Point) {
  const dx = Math.max(box.left - point.x, 0, point.x - box.right);
  const dy = Math.max(box.top - point.y, 0, point.y - box.bottom);
  return Math.hypot(dx, dy);
}

type ChartInteractionContextValue = {
  state: ValueStore<Interaction>;
  activeKey: ValueStore<string | null>;
  activeNodeId: ValueStore<string | null>;
  contentId: string;
  triggerId: string;
  cancelHoverClear: () => void;
  clearFocused: (key: string) => void;
  dismissActive: () => void;
  pointerLeft: () => void;
  pointerMoved: (point: Point) => void;
  scheduleHoverClear: (key: string, point?: Point) => void;
  setFocused: (value: ActiveChartValue) => void;
  setHovered: (value: ActiveChartValue, point?: Point) => void;
  setSurface: (element: HTMLElement | null) => void;
};

export const [ChartInteractionContext, useChartInteraction, useOptionalChartInteraction] =
  createRequiredContext<ChartInteractionContextValue>("a chart root");

export function useActiveChartValue() {
  const state = useOptionalChartInteraction()?.state ?? outsideChart;
  return useStoreSelector(state, (value) => value.active?.details ?? null);
}

export type ChartInteractionProviderProps = {
  children: ReactNode;
};

/** Tracks the hovered and focused chart value so ChartTooltip can follow whichever was reached last. */
export function ChartInteractionProvider({ children }: ChartInteractionProviderProps) {
  const generatedId = useId();
  const [context] = useState(() => createInteraction(generatedId));
  useEffect(() => context.cancelHoverClear, [context]);
  return <ChartInteractionContext value={context}>{children}</ChartInteractionContext>;
}

function createInteraction(generatedId: string): ChartInteractionContextValue {
  const state = createValueStore(empty);
  const activeKey = createValueStore<string | null>(null);
  const activeNodeId = createValueStore<string | null>(null);
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let focused: ActiveChartValue | null = null;
  let hovered: ActiveChartValue | null = null;
  let dismissedKey: string | null = null;
  let surface: HTMLElement | null = null;
  let pointer: Point | undefined;
  // Where the pointer was at Escape: a mark uncovered by the tooltip is not a new hover.
  let dismissedAt: Point | undefined;
  // The mark the pointer is on right now; `hovered` outlives it on the way to the tooltip.
  let under: ActiveChartValue | null = null;
  // Set while the pointer crosses from a mark to the tooltip, over gaps and other marks.
  let travel: { from: Point; to: DOMRect } | null = null;
  function publish(active: ActiveChartValue | null) {
    state.set({ active, hoveredKey: hovered?.key ?? null, dismissedKey });
    activeKey.set(active?.key ?? null);
    activeNodeId.set(active?.details.kind === "sankey" ? active.details.value.id : null);
  }
  function activate(value: ActiveChartValue) {
    if (dismissedKey === value.key) dismissedKey = null;
    publish(value);
  }
  function stopTravel() {
    clearTimeout(hoverTimer);
    travel = null;
  }
  /** Settles on what is under the pointer after `delay`, unless something happens before. */
  function settleAfter(delay: number) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(settle, delay);
  }
  /**
   * The pointer is on its way at `point`. It may rest as long as it likes in a gap that took it
   * closer to the tooltip; over another mark or no closer than it began, resting ends the travel.
   */
  function travelAt(point: Point) {
    if (!travel) return;
    clearTimeout(hoverTimer);
    const closer = distanceTo(travel.to, point) < distanceTo(travel.to, travel.from);
    if (under || !closer) settleAfter(restDelay);
  }
  function hover(value: ActiveChartValue) {
    stopTravel();
    hovered = value;
    activate(value);
  }
  function settle() {
    stopTravel();
    if (under) {
      hover(under);
      return;
    }
    hovered = null;
    publish(focused);
  }
  return {
    state,
    activeKey,
    activeNodeId,
    contentId: `${generatedId}-chart-tooltip`,
    triggerId: `${generatedId}-chart-value`,
    cancelHoverClear: stopTravel,
    clearFocused(key) {
      if (focused?.key !== key) return;
      focused = null;
      publish(hovered);
    },
    dismissActive() {
      const { active } = state.get();
      if (!active) return;
      stopTravel();
      dismissedAt = pointer;
      // Only a mark that still has the pointer or the focus stays active without its tooltip.
      hovered = under;
      const kept = active.key === focused?.key ? focused : (under ?? focused);
      dismissedKey = kept?.key ?? null;
      publish(kept);
    },
    pointerLeft() {
      if (travel) settleAfter(clearDelay);
    },
    pointerMoved(point) {
      pointer = point;
      if (!travel) return;
      if (headingTo(point, travel.from, travel.to)) travelAt(point);
      else settle();
    },
    scheduleHoverClear(key, point) {
      if (under?.key === key) under = null;
      if (travel || hovered?.key !== key) return;
      const to = surface?.getBoundingClientRect();
      const from = pointer ?? point;
      if (to?.width && from && point && state.get().active?.key === key) {
        if (headingTo(point, from, to)) {
          travel = { from, to };
          travelAt(point);
          return;
        }
      }
      settleAfter(clearDelay);
    },
    setFocused(value) {
      stopTravel();
      // A mark the pointer has left must not come back when this one loses focus.
      hovered = under;
      focused = value;
      activate(value);
    },
    setHovered(value, point) {
      under = value;
      if (dismissedAt && point?.x === dismissedAt.x && point.y === dismissedAt.y) return;
      dismissedAt = undefined;
      if (travel && point && hovered?.key !== value.key) {
        if (headingTo(point, travel.from, travel.to)) {
          travelAt(point);
          return;
        }
      }
      hover(value);
    },
    setSurface(element) {
      surface = element;
    },
  };
}
