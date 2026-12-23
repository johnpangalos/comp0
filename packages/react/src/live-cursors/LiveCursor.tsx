import { type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useLiveCursorsContext } from "./live-cursors-shared.js";

export type LiveCursorProps = ComponentProps<"div"> &
  AsProp & {
    /** Identifies the person, as in LiveSelection and LiveCursorsFollow. */
    value: string;
    /** Distance from the left of the surface, as a fraction from 0 to 1. */
    x: number;
    /** Distance from the top of the surface, as a fraction from 0 to 1. */
    y: number;
  };

/**
 * Someone else's pointer. Place it with `left: var(--comp0-live-cursor-x)` and
 * `top: var(--comp0-live-cursor-y)`. It never takes pointer input, and it is hidden from
 * assistive technology, where constant movement is noise. Keep each person's position in
 * a component of its own, so one moving pointer does not render the others.
 */
export function LiveCursor({ as, value, x, y, style, ref, ...props }: LiveCursorProps) {
  const { cursors } = useLiveCursorsContext("LiveCursor");
  const cursorRef = useComposedRefs<HTMLDivElement>(ref, (element) => {
    if (!element) return;
    cursors.set(value, element);
    return () => {
      if (cursors.get(value) === element) cursors.delete(value);
    };
  });

  const position: Record<string, string> = {
    "--comp0-live-cursor-x": `${x * 100}%`,
    "--comp0-live-cursor-y": `${y * 100}%`,
  };
  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="live-cursor"
      {...props}
      ref={cursorRef}
      aria-hidden="true"
      data-value={value}
      style={{ pointerEvents: "none", ...position, ...style }}
    />
  );
}
