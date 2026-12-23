import { createRequiredContext } from "../internal/context.js";

type MessagesFollowContextValue = {
  following: boolean;
  unseen: number;
  setFollowing: (following: boolean) => void;
  setUnseen: (count: number) => void;
  setViewport: (element: HTMLElement | null) => void;
  /** Shows the newest message, follows again, and focuses the viewport. */
  showLatest: () => void;
  focusViewport: () => void;
};

export const [MessagesFollowContext, useMessagesFollowContext] =
  createRequiredContext<MessagesFollowContextValue>("MessagesFollow");
