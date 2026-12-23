import { useValueStore } from "../internal/value-store.js";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type FocusEvent,
  type PointerEvent,
} from "react";
import { dataAttr, useControllableState } from "@comp0/core";
import { useCollectionPass, useCollectionSeed } from "../internal/collection-pass.js";
import { useOrderedCollection } from "../internal/ordered-collection.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useCarouselNavigationFocus } from "./carousel-focus.js";
import { CarouselContext, SlideContext } from "./carousel-shared.js";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(notify: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function readReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia(reducedMotionQuery).matches;
}

export type CarouselProps = Omit<ComponentProps<"section">, "defaultValue" | "onChange" | "value"> &
  AsProp & {
    /** Controlled index of the current slide. */
    value?: number | undefined;
    /** Initial slide index when uncontrolled. */
    defaultValue?: number | undefined;
    /** Receives the next slide index. */
    onChange?: ((value: number) => void) | undefined;
    /** Previous on the first slide and Next on the last wrap around. */
    loop?: boolean | undefined;
    /** Milliseconds between automatic advances; omit for a manually rotated carousel. */
    autoplay?: number | undefined;
  };

/**
 * APG grouped carousel root. Needs an accessible name: pass aria-label (or
 * aria-labelledby) naming the content, such as "Featured articles". With
 * autoplay set, rotation advances cyclically but pauses on hover. Reduced
 * motion starts autoplay stopped, and CarouselAutoplayToggle still starts it.
 * Keyboard focus stops rotation until the user restarts it with the toggle.
 * Slides register in document order, so each announces its "N of M" position
 * automatically.
 */
export function Carousel({
  as,
  value,
  defaultValue = 0,
  onChange,
  loop,
  autoplay,
  onBlur,
  onFocus,
  onPointerEnter,
  onPointerLeave,
  children,
  ...props
}: CarouselProps) {
  const index = useValueStore(defaultValue);
  const [currentIndex, setCurrentIndex] = useControllableState({
    value,
    defaultValue,
    onChange(nextIndex) {
      if (value === undefined) index.set(nextIndex);
      onChange?.(nextIndex);
    },
  });
  const seed = useCollectionSeed();
  const renderOrder = useCollectionSeed();
  const slides = useOrderedCollection(seed, renderOrder);
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);

  const autoplayEnabled = Boolean(autoplay);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    readReducedMotion,
    () => false,
  );
  // Reduced motion stops rotation whenever it turns on, but stays user state rather than a derived
  // value so that pressing Play afterwards can still start rotation.
  const reducedAutoplay = autoplayEnabled && reducedMotion;
  const [seenReducedAutoplay, setSeenReducedAutoplay] = useState(false);
  if (reducedAutoplay !== seenReducedAutoplay) {
    setSeenReducedAutoplay(reducedAutoplay);
    if (reducedAutoplay) setStopped(true);
  }

  // The root renders ahead of its collection pass, so on the server and while hydrating it knows
  // no slides yet and does not rotate; the parts that render the count read it after the pass.
  const count = useSyncExternalStore(slides.subscribe, slides.size, () => 0);
  const resolvedLoop = Boolean(loop);
  const rotating = autoplayEnabled && !stopped && !hovered && count > 1;

  useEffect(() => {
    if (!rotating || !autoplay) return;
    const id = window.setInterval(() => {
      // Auto-rotation is cyclic regardless of loop, matching APG carousels.
      setCurrentIndex((current) => (current + 1) % count);
    }, autoplay);
    return () => window.clearInterval(id);
  }, [rotating, autoplay, count, setCurrentIndex]);

  const next = () => {
    if (count === 0) return;
    if (currentIndex < count - 1) {
      setCurrentIndex(currentIndex + 1);
      return;
    }
    if (resolvedLoop) setCurrentIndex(0);
  };

  const previous = () => {
    if (count === 0) return;
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      return;
    }
    if (resolvedLoop) setCurrentIndex(count - 1);
  };

  const focus = useCarouselNavigationFocus();
  const pass = useCollectionPass(seed, children);
  const Part = partElement(as, "section");
  return (
    <CarouselContext
      value={{
        value: currentIndex,
        loop: resolvedLoop,
        autoplay,
        rotating,
        stopped,
        slides,
        seed,
        renderOrder,
        previous,
        next,
        setStopped,
      }}
    >
      <SlideContext value={{ slides, seed, renderOrder, index, value }}>
        {pass}
        <Part
          data-comp0="carousel"
          {...props}
          role="group"
          aria-roledescription="carousel"
          data-rotating={dataAttr(rotating)}
          data-stopped={dataAttr(stopped)}
          onPointerEnter={(event: PointerEvent<HTMLElement>) => {
            onPointerEnter?.(event);
            if (!event.defaultPrevented) setHovered(true);
          }}
          onPointerLeave={(event: PointerEvent<HTMLElement>) => {
            onPointerLeave?.(event);
            if (!event.defaultPrevented) setHovered(false);
          }}
          onBlur={(event: FocusEvent<HTMLElement>) => {
            onBlur?.(event);
            focus.onBlur(event);
          }}
          onFocus={(event: FocusEvent<HTMLElement>) => {
            onFocus?.(event);
            focus.onFocus(event);
            // Pointer activation can focus the rotation button before click.
            // Do not turn its Pause action into Play on that focus event.
            if (!event.defaultPrevented && autoplay && event.target.matches(":focus-visible")) {
              setStopped(true);
            }
          }}
        >
          {children}
        </Part>
      </SlideContext>
    </CarouselContext>
  );
}
