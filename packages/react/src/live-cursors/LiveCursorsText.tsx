import { useEffect, useEffectEvent, useRef, type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { selectionAnchor } from "../text-review/text-review-range.js";
import type { TextReviewAnchor } from "../text-review/text-review-shared.js";
import { useLiveCursorsContext } from "./live-cursors-shared.js";

export type LiveCursorsTextProps = ComponentProps<"div"> &
  AsProp & {
    /** Receives this person's own selected text, and `null` once nothing is selected. */
    onSelectText?: ((anchor: TextReviewAnchor | null) => void) | undefined;
  };

/** The text people select in. Keep LiveCursor outside it, so names never mix with the text. */
export function LiveCursorsText({ as, onSelectText, ref, ...props }: LiveCursorsTextProps) {
  const { text, setText } = useLiveCursorsContext("LiveCursorsText");
  const reported = useRef<TextReviewAnchor | null>(null);
  const textRef = useComposedRefs<HTMLDivElement>(ref, setText);

  const selectionChanged = useEffectEvent(() => {
    const selection = text?.ownerDocument.getSelection();
    if (!text || !selection) return;
    // Undefined means the selection is somewhere else on the page.
    const anchor = selectionAnchor(text, selection) ?? null;
    const last = reported.current;
    if (anchor?.start === last?.start && anchor?.end === last?.end) return;
    reported.current = anchor;
    onSelectText?.(anchor);
  });

  useEffect(() => {
    const document = text?.ownerDocument;
    if (!document) return;
    const listener = () => selectionChanged();
    document.addEventListener("selectionchange", listener);
    return () => document.removeEventListener("selectionchange", listener);
  }, [text]);

  const Part = partElement(as, "div");
  return <Part data-comp0="live-cursors-text" tabIndex={-1} {...props} ref={textRef} />;
}
