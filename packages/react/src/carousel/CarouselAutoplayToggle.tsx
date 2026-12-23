import { useRef, type ComponentProps, type MouseEvent, type PointerEvent } from "react";
import { dataAttr } from "@comp0/core";
import { useIsCollectionPass } from "../internal/collection-pass.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useCarouselContext } from "./carousel-shared.js";

export type CarouselAutoplayToggleProps = ComponentProps<"button"> & AsProp;

/**
 * Native button that stops and restarts auto-rotation; stopping here stays
 * stopped until pressed again, just like a keyboard focus stop and unlike
 * a temporary hover pause (WCAG 2.2.2). Its aria-label follows the state — "Pause carousel" while
 * rotation is on, "Play carousel" once stopped — so it renders nothing when
 * the carousel has no autoplay. Place it first inside the carousel so
 * keyboard users reach it before the slides (APG).
 */
export function CarouselAutoplayToggle({
  as,
  onClick,
  onPointerCancel,
  onPointerDown,
  ...props
}: CarouselAutoplayToggleProps) {
  const carousel = useCarouselContext("CarouselAutoplayToggle");
  const collecting = useIsCollectionPass();
  const pointerStopped = useRef<boolean | undefined>(undefined);
  if (collecting || carousel.autoplay === undefined) return null;
  let label = props["aria-label"];
  if (label === undefined) label = carousel.stopped ? "Play carousel" : "Pause carousel";

  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="carousel-autoplay-toggle"
      type={as === undefined || as === "button" ? "button" : undefined}
      {...props}
      aria-label={label}
      data-stopped={dataAttr(carousel.stopped)}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(event);
        // Record which action the user pressed, before native focus can stop
        // rotation in a browser configured to show focus on pointer clicks.
        pointerStopped.current =
          event.button === 0 && !event.defaultPrevented ? carousel.stopped : undefined;
      }}
      onPointerCancel={(event: PointerEvent<HTMLButtonElement>) => {
        pointerStopped.current = undefined;
        onPointerCancel?.(event);
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        let stopped = carousel.stopped;
        if (event.detail > 0) stopped = pointerStopped.current ?? stopped;
        pointerStopped.current = undefined;
        onClick?.(event);
        if (!event.defaultPrevented) carousel.setStopped(!stopped);
      }}
    />
  );
}
