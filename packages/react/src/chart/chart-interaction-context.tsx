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

type ChartInteractionContextValue = {
  state: ValueStore<Interaction>;
  activeKey: ValueStore<string | null>;
  activeNodeId: ValueStore<string | null>;
  contentId: string;
  triggerId: string;
  cancelHoverClear: () => void;
  clearFocused: (key: string) => void;
  dismissActive: () => void;
  scheduleHoverClear: (key: string) => void;
  setFocused: (value: ActiveChartValue) => void;
  setHovered: (value: ActiveChartValue) => void;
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
  function publish(active: ActiveChartValue | null) {
    state.set({ active, hoveredKey: hovered?.key ?? null, dismissedKey });
    activeKey.set(active?.key ?? null);
    activeNodeId.set(active?.details.kind === "sankey" ? active.details.value.id : null);
  }
  function activate(value: ActiveChartValue) {
    if (dismissedKey === value.key) dismissedKey = null;
    publish(value);
  }
  return {
    state,
    activeKey,
    activeNodeId,
    contentId: `${generatedId}-chart-tooltip`,
    triggerId: `${generatedId}-chart-value`,
    cancelHoverClear() {
      clearTimeout(hoverTimer);
    },
    clearFocused(key) {
      if (focused?.key !== key) return;
      focused = null;
      publish(hovered);
    },
    dismissActive() {
      const { active } = state.get();
      if (!active) return;
      dismissedKey = active.key;
      publish(active);
    },
    scheduleHoverClear(key) {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        if (hovered?.key !== key) return;
        hovered = null;
        publish(focused);
      }, 150);
    },
    setFocused(value) {
      focused = value;
      activate(value);
    },
    setHovered(value) {
      clearTimeout(hoverTimer);
      hovered = value;
      activate(value);
    },
  };
}
