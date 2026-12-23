import type { RefObject } from "react";
import type { Collection } from "@comp0/core";
import type { useCollectionFocusRecovery } from "../internal/collection-focus-recovery.js";
import { createRequiredContext } from "../internal/context.js";

type DiscussionContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  resolved: boolean;
  setResolved: (resolved: boolean) => void;
  repliesId: string;
  rootRef: RefObject<HTMLDivElement | null>;
  /** Focuses the control that undoes the last resolve or reopen, or the thread itself. */
  focusAfterResolve: () => void;
};

export const [DiscussionContext, useDiscussionContext] =
  createRequiredContext<DiscussionContextValue>("Discussion");

type DiscussionListContextValue = {
  collection: Collection;
  recovery: ReturnType<typeof useCollectionFocusRecovery>;
};

export const [DiscussionListContext, , useOptionalDiscussionListContext] =
  createRequiredContext<DiscussionListContextValue>("DiscussionList");
