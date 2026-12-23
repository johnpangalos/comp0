import { createRequiredContext } from "../internal/context.js";

/** A position from the top-left of the surface, as fractions from 0 to 1. */
export type LiveCursorPoint = { x: number; y: number };

type LiveCursorsContextValue = {
  /** The text part, once it has attached. */
  text: HTMLElement | null;
  /** Changes whenever the text part's content does, so ranges are found again. */
  revision: number;
  setText: (element: HTMLElement | null) => void;
  cursors: Map<string, HTMLElement>;
  selections: Map<string, Range>;
  follow: (value: string) => void;
};

export const [LiveCursorsContext, useLiveCursorsContext] =
  createRequiredContext<LiveCursorsContextValue>("LiveCursors");
