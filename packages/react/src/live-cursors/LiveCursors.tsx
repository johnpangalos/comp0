import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
} from "react";
import { useComposedRefs } from "@comp0/core";
import { clampPoint } from "../image-review/image-review-model.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { revealRange } from "../text-review/text-review-range.js";
import { LiveCursorsContext, type LiveCursorPoint } from "./live-cursors-shared.js";

const focusable =
  "a[href], button, input, select, textarea, [tabindex], [contenteditable]:not([contenteditable=false])";

export type LiveCursorsProps = Omit<ComponentProps<"div">, "onMove"> &
  AsProp & {
    /**
     * Receives this person's own pointer position, at most once a frame, and `null` when
     * it leaves. Send it to the others; how often to send is up to the transport.
     */
    onMove?: ((point: LiveCursorPoint | null) => void) | undefined;
  };

/**
 * A shared surface that shows where other people are. The host sends and receives the
 * positions. Give it `position: relative`, and place cursors with their custom
 * properties. For anyone who cannot see the cursors, offer LiveCursorsFollow.
 */
export function LiveCursors({ as, onMove, ref, ...props }: LiveCursorsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState<HTMLElement | null>(null);
  const [revision, setRevision] = useState(0);
  const [cursors] = useState(() => new Map<string, HTMLElement>());
  const [selections] = useState(() => new Map<string, Range>());
  const frame = useRef(0);
  const surfaceRef = useComposedRefs<HTMLDivElement>(ref, rootRef);

  useLayoutEffect(() => {
    if (!text) return;
    const observer = new MutationObserver(() => setRevision((current) => current + 1));
    observer.observe(text, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [text]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const report = (point: LiveCursorPoint | null) => {
    if (!onMove) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => onMove(point));
  };

  const follow = (value: string) => {
    const range = selections.get(value);
    if (range && text) {
      revealRange(range);
      const start = range.startContainer.parentElement;
      const target = start?.closest<HTMLElement>(focusable);
      (target && text.contains(target) ? target : text).focus({ preventScroll: true });
      // Reading continues from here, so a screen reader starts at the person's text.
      text.ownerDocument.getSelection()?.collapse(range.startContainer, range.startOffset);
      return;
    }
    const cursor = cursors.get(value);
    if (!cursor) return;
    cursor.scrollIntoView({ block: "center", inline: "nearest" });
    rootRef.current?.focus({ preventScroll: true });
  };

  const Part = partElement(as, "div");
  return (
    <LiveCursorsContext value={{ text, revision, setText, cursors, selections, follow }}>
      <Part
        data-comp0="live-cursors"
        tabIndex={-1}
        {...props}
        ref={surfaceRef}
        role={props.role ?? "group"}
        onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
          props.onPointerMove?.(event);
          const box = event.currentTarget.getBoundingClientRect();
          if (box.width === 0 || box.height === 0) return;
          report(
            clampPoint(
              (event.clientX - box.left) / box.width,
              (event.clientY - box.top) / box.height,
            ),
          );
        }}
        onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
          props.onPointerLeave?.(event);
          report(null);
        }}
      />
    </LiveCursorsContext>
  );
}
