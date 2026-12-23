import { useLayoutEffect } from "react";
import { textRangeResolver } from "../text-review/text-review-range.js";
import type { TextReviewAnchor } from "../text-review/text-review-shared.js";
import { useLiveCursorsContext } from "./live-cursors-shared.js";

export type LiveSelectionProps = {
  /** Identifies the person, as in LiveCursor and LiveCursorsFollow. */
  value: string;
  /** The text they selected, as `onSelectText` reported it on their side. */
  anchor: TextReviewAnchor;
  /**
   * The CSS highlight to paint it with, styled as `::highlight(name)`. People may share
   * one. Defaults to `comp0-live-selection`.
   */
  highlight?: string | undefined;
};

/** Someone else's selected text, painted without touching the text's markup. */
export function LiveSelection({
  value,
  anchor,
  highlight = "comp0-live-selection",
}: LiveSelectionProps) {
  const { text, revision, selections } = useLiveCursorsContext("LiveSelection");
  // As a string, so a new object for the same place does not repaint.
  const key = JSON.stringify(anchor);

  useLayoutEffect(() => {
    if (!text) return;
    const place = JSON.parse(key) as TextReviewAnchor;
    const range = textRangeResolver(text, text.textContent ?? "")(place);
    if (!range) return;
    selections.set(value, range);

    const view = text.ownerDocument.defaultView;
    const registry = view?.CSS?.highlights;
    if (registry && view?.Highlight) {
      const painted = registry.get(highlight) ?? new view.Highlight();
      painted.add(range);
      registry.set(highlight, painted);
    }
    return () => {
      if (selections.get(value) === range) selections.delete(value);
      const painted = registry?.get(highlight);
      if (painted?.delete(range) && painted.size === 0) registry?.delete(highlight);
    };
  }, [text, revision, selections, value, key, highlight]);

  return null;
}
