import { useEffect, useId, useRef, type ReactNode } from "react";
import { dataAttr, useControllableState } from "@comp0/core";
import { useWarnOnce } from "../internal/dev.js";
import { useEscapeDismiss } from "../internal/overlay/index.js";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { PreviewContext } from "./preview-shared.js";

export type PreviewProps = RootProps<{
  /** Base for the generated trigger and content ids; also the wrapper id when `as` is set. */
  id?: string | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  /** Receives the next open state; native cancel, close, and toggle events stay on content parts. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Milliseconds the pointer must rest on the trigger before the preview opens; focus opens immediately. */
  openDelay?: number | undefined;
  /** Milliseconds after the pointer or focus leaves before the preview closes. */
  closeDelay?: number | undefined;
  children?: ReactNode | undefined;
}>;

export function Preview({
  as,
  children,
  closeDelay = 300,
  defaultOpen = false,
  id,
  onOpenChange,
  open: openProp,
  openDelay = 600,
  ...props
}: PreviewProps) {
  const warn = useWarnOnce();
  if (openDelay < 0 || closeDelay < 0) {
    warn(
      `Preview:negative-delay:${openDelay}:${closeDelay}`,
      `Preview delays must be non-negative; received openDelay ${openDelay} and closeDelay ${closeDelay}. Negative delays were treated as 0.`,
    );
  }
  const openDelayMs = Math.max(0, openDelay);
  const closeDelayMs = Math.max(0, closeDelay);
  const generatedId = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const intentTimer = useRef<number | undefined>(undefined);
  const cardRef = useRef<HTMLElement | null>(null);
  const pointerOn = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  // Asked when the card is about to close rather than tracked: an element that is removed or
  // hidden reports neither a blur nor a leave. Focus from a click doesn't keep the card.
  const inUse = () => {
    if (pointerOn.current?.isConnected) return true;
    if (triggerRef.current?.matches(":focus-visible")) return true;
    const card = cardRef.current;
    return Boolean(
      card && (card.matches(":focus-visible") || card.querySelector(":focus-visible")),
    );
  };
  const context = {
    open,
    setOpen(next: boolean) {
      window.clearTimeout(intentTimer.current);
      setOpen(next);
    },
    // Opening waits for hover intent so a pointer passing over the trigger
    // does not flash the card; closing waits so the pointer can travel from
    // the trigger onto the card (WCAG 1.4.13).
    scheduleOpen() {
      window.clearTimeout(intentTimer.current);
      intentTimer.current = window.setTimeout(() => setOpen(true), openDelayMs);
    },
    scheduleClose() {
      window.clearTimeout(intentTimer.current);
      intentTimer.current = window.setTimeout(() => {
        if (!inUse()) setOpen(false);
      }, closeDelayMs);
    },
    cancelClose() {
      window.clearTimeout(intentTimer.current);
    },
    triggerId: `${id ?? generatedId}-trigger`,
    contentId: `${id ?? generatedId}-content`,
    setTriggerElement(element: HTMLElement | null) {
      triggerRef.current = element;
    },
    setCardElement(element: HTMLElement | null) {
      cardRef.current = element;
    },
    setPointerOn(element: HTMLElement | null) {
      pointerOn.current = element;
    },
  };
  useEffect(() => () => window.clearTimeout(intentTimer.current), []);
  // A card that hides under the pointer reports no leave.
  useEffect(() => {
    if (!open && pointerOn.current === cardRef.current) pointerOn.current = null;
  }, [open]);
  useEscapeDismiss(open, triggerRef, setOpen);
  const Root = rootElement(as);
  return (
    <PreviewContext value={context}>
      <Root data-comp0="preview" {...props} id={id} data-open={dataAttr(open)}>
        {children}
      </Root>
    </PreviewContext>
  );
}
