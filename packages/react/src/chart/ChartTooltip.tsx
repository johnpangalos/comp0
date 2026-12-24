import { useStoreSelector } from "../internal/value-store.js";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  placementSurfaceStyle,
  triggerAnchorStyle,
  type PopoverPlacementProps,
} from "../internal/overlay/index.js";
import { useChartInteraction } from "./chart-interaction-context.js";
import { type ChartValueDetails } from "./chart-value-details.js";

export type ChartTooltipProps = Omit<ComponentProps<"div">, "children"> &
  AsProp &
  PopoverPlacementProps & {
    /** Details for the value currently reached by pointer or keyboard; defaults to its label. */
    children?: ReactNode | ((details: ChartValueDetails) => ReactNode);
  };

export function ChartTooltip({
  as,
  children,
  offset = 8,
  onPointerEnter,
  onPointerLeave,
  placement = "top",
  ref,
  style,
  ...props
}: ChartTooltipProps) {
  const interaction = useChartInteraction("ChartTooltip");
  const state = useStoreSelector(interaction.state, (value) => value);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(surfaceRef, ref);
  const open = Boolean(state.active && state.active.key !== state.dismissedKey);
  const activeDetails = state.active?.details;
  const activeElement = state.active?.element;
  const [anchorBounds, setAnchorBounds] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!open || !activeElement) {
      setAnchorBounds(null);
      return;
    }
    const ownerWindow = activeElement.ownerDocument.defaultView;
    const updateAnchorBounds = () => setAnchorBounds(activeElement.getBoundingClientRect());
    updateAnchorBounds();
    ownerWindow?.addEventListener("resize", updateAnchorBounds);
    ownerWindow?.addEventListener("scroll", updateAnchorBounds, true);
    return () => {
      ownerWindow?.removeEventListener("resize", updateAnchorBounds);
      ownerWindow?.removeEventListener("scroll", updateAnchorBounds, true);
    };
  }, [activeElement, open]);
  useEffect(() => {
    if (!open) return;
    const ownerDocument = surfaceRef.current?.ownerDocument;
    if (!ownerDocument) return;
    const dismiss = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") interaction.dismissActive();
    };
    const follow = (event: globalThis.PointerEvent) =>
      interaction.pointerMoved({ x: event.clientX, y: event.clientY });
    ownerDocument.addEventListener("keydown", dismiss, true);
    ownerDocument.addEventListener("pointermove", follow, true);
    const page = ownerDocument.documentElement;
    page.addEventListener("pointerleave", interaction.pointerLeft);
    return () => {
      ownerDocument.removeEventListener("keydown", dismiss, true);
      ownerDocument.removeEventListener("pointermove", follow, true);
      page.removeEventListener("pointerleave", interaction.pointerLeft);
    };
  }, [interaction, open]);
  useEffect(() => {
    interaction.setSurface(surfaceRef.current);
    return () => interaction.setSurface(null);
  });

  let content: ReactNode;
  if (activeDetails) {
    content =
      typeof children === "function" ? children(activeDetails) : (children ?? activeDetails.label);
  }

  const Part = partElement(as, "div");
  return (
    <>
      <span
        aria-hidden="true"
        hidden={!anchorBounds}
        style={triggerAnchorStyle(interaction.triggerId, {
          position: "fixed",
          pointerEvents: "none",
          left: anchorBounds?.left,
          top: anchorBounds?.top,
          width: anchorBounds?.width,
          height: anchorBounds?.height,
        })}
      />
      <Part
        data-comp0="chart-tooltip"
        {...props}
        ref={composedRef}
        id={props.id ?? interaction.contentId}
        role={props.role ?? "tooltip"}
        hidden={!open || !anchorBounds}
        style={placementSurfaceStyle(placement, offset, interaction.triggerId, {
          position: "fixed",
          ...style,
        })}
        data-open={dataAttr(open)}
        onPointerEnter={(event: PointerEvent<HTMLDivElement>) => {
          onPointerEnter?.(event);
          if (!event.defaultPrevented) interaction.cancelHoverClear();
        }}
        onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
          onPointerLeave?.(event);
          const hoveredKey = state.hoveredKey;
          if (!event.defaultPrevented && hoveredKey) interaction.scheduleHoverClear(hoveredKey);
        }}
      >
        {content}
      </Part>
    </>
  );
}
