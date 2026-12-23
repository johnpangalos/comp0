import { createRequiredContext } from "../internal/context.js";

export type PreviewHold = "trigger-pointer" | "trigger-focus" | "card-pointer" | "card-focus";

export type PreviewContextValue = {
  open: boolean;
  contentId: string;
  triggerId: string;
  setOpen: (open: boolean) => void;
  /** The pointer arrived on the trigger: opens after the hover intent delay. */
  scheduleOpen: () => void;
  /** The pointer or focus is on the trigger or the card, which keeps the card open. */
  hold: (hold: PreviewHold) => void;
  /** One of them left; the card closes once none is left (WCAG 1.4.13). */
  release: (hold: PreviewHold) => void;
  setTriggerElement: (element: HTMLElement | null) => void;
};

export const [PreviewContext, usePreviewContext] =
  createRequiredContext<PreviewContextValue>("Preview");
