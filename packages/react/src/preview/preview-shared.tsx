import { createRequiredContext } from "../internal/context.js";

export type PreviewContextValue = {
  open: boolean;
  contentId: string;
  triggerId: string;
  setOpen: (open: boolean) => void;
  scheduleOpen: () => void;
  /** The pointer or focus left: closes, unless either is still on the trigger or the card. */
  scheduleClose: () => void;
  cancelClose: () => void;
  /** The trigger or card the pointer is on, or null once it left. */
  setPointerOn: (element: HTMLElement | null) => void;
  setTriggerElement: (element: HTMLElement | null) => void;
  setCardElement: (element: HTMLElement | null) => void;
};

export const [PreviewContext, usePreviewContext] =
  createRequiredContext<PreviewContextValue>("Preview");
