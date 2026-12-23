import { createRequiredContext } from "../context.js";

export type OverlayContextValue = {
  contentId: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerId: string;
  focusTrigger: () => void;
  setTriggerElement: (element: HTMLElement | null) => void;
};

export type PopoverContextValue = OverlayContextValue & {
  requestClose: () => void;
};

type TooltipContextValue = OverlayContextValue & {
  cancelClose: () => void;
  scheduleClose: () => void;
};

export const [DialogContext, useRequiredDialogContext] =
  createRequiredContext<OverlayContextValue>("Dialog");

/**
 * Popover and the picker roots (Select, Combobox, DatePicker, ...)
 * provide this. Tooltip and Preview do not: they wrap other triggers, which must still reach
 * their own popover. The optional reader serves parts that also work without an open-state owner.
 */
export const [PopoverContext, useRequiredPopoverContext, usePopoverContext] =
  createRequiredContext<PopoverContextValue>("Popover");

export const [TooltipContext, useRequiredTooltipContext] =
  createRequiredContext<TooltipContextValue>("Tooltip");
