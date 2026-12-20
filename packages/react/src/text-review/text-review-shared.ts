import { type Selection } from "../internal/selection.js";
import { createRequiredContext } from "../internal/context.js";

export type TextReviewAnchor = {
  /** Offsets in UTF-16 code units within TextReviewPassage's textContent. */
  start: number;
  end: number;
  exact: string;
  prefix: string;
  suffix: string;
};

export type TextReviewAnnotation = {
  /** Identifier shared with the matching TextReviewComment. */
  value: string;
  anchor: TextReviewAnchor;
};

type TextReviewContextValue = {
  selection: Selection;
  text: string;
  canAdd: boolean;
  setContent: (element: HTMLElement | null) => void;
  selectOffsets: (start: number, end: number) => void;
  add: () => void;
  /** Selects an annotation and brings its passage into view. */
  select: (value: string) => void;
  activateAt: (x: number, y: number) => void;
};

export const [TextReviewContext, useTextReviewContext] =
  createRequiredContext<TextReviewContextValue>("TextReview");
