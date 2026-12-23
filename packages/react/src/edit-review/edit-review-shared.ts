import type { Collection } from "@comp0/core";
import type { useCollectionFocusRecovery } from "../internal/collection-focus-recovery.js";
import { createRequiredContext } from "../internal/context.js";
import type { Selection } from "../internal/selection.js";
import type { EditReviewEdit, EditSpan } from "./edit-review-model.js";

export type EditReviewView = "markup" | "original" | "result";

type EditReviewContextValue = {
  text: string;
  view: EditReviewView;
  spans: readonly EditSpan[];
  edits: ReadonlyMap<string, EditReviewEdit>;
  /** Values of the edits that can be applied where they are. */
  available: ReadonlySet<string>;
  selection: Selection;
  select: (value: string) => void;
  accept: (value: string) => void;
  reject: (value: string) => void;
  collection: Collection;
  recovery: ReturnType<typeof useCollectionFocusRecovery>;
  /** Remembers which control had focus, so the next edit offers the same one. */
  noteFocus: (target: EventTarget) => void;
  setPassage: (element: HTMLElement | null) => void;
};

export const [EditReviewContext, useEditReviewContext] =
  createRequiredContext<EditReviewContextValue>("EditReview");

type EditReviewItemContextValue = { value: string; changeId: string; available: boolean };

export const [EditReviewItemContext, useEditReviewItemContext] =
  createRequiredContext<EditReviewItemContextValue>("EditReviewItem");
