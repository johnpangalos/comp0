import { useEffect, useRef, useState, type Ref, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { useComposedRefs, useEventCallback } from "@comp0/core";
import { mayMoveFocus, useBusy } from "../busy.js";
import { listenDialogCommands } from "./dialog-commands.js";

type ModalDialogOptions = {
  open: boolean;
  setOpen: (open: boolean) => void;
  ref?: Ref<HTMLDialogElement> | undefined;
  onCancel?: ((event: SyntheticEvent<HTMLDialogElement>) => void) | undefined;
  onClose?: ((event: SyntheticEvent<HTMLDialogElement>) => void) | undefined;
};

/**
 * Keeps a native `<dialog>` in sync with an owner's open state (Dialog, Drawer, Tour):
 * `showModal()` on open, `close()` on close, focus restored to the previously focused
 * element, and Escape / native close routed back through `setOpen(false)`. Native invoker
 * commands aimed at the dialog are routed the same way, so the owner can reject them.
 *
 * A native close request asks the owner first and then proceeds on its own, so the browser
 * applies the request's return value. An owner that closes later gets no return value from it.
 *
 * Inside a busy region the native modal waits unless the user just asked for it:
 * `showModal()` always moves focus, so a dialog that opens on its own stays unshown
 * until the region settles, then opens and takes focus as usual.
 * Spread the returned `props` (`ref`, `onCancel` and `onClose`) on the dialog element.
 */
export function useModalDialog({ onCancel, onClose, open, ref, setOpen }: ModalDialogOptions) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const nativeCloseRef = useRef(false);
  const dismissingRef = useRef(false);
  const wasOpenRef = useRef(false);
  const composedRef = useComposedRefs(dialogRef, setDialog, ref);
  const busy = useBusy();

  const isOpen = useEventCallback(() => open);
  const requestOpen = useEventCallback(() => setOpen(true));

  /**
   * Asks the owner to close and returns whether it did. `native` leaves closing the element to
   * the default action of the event that asked, which also applies its return value.
   */
  const requestClose = (native: boolean) => {
    nativeCloseRef.current = native;
    // That default action follows at once, so the owner has to answer now.
    flushSync(() => setOpen(false));
    nativeCloseRef.current = false;
    if (isOpen()) return false;
    setTimeout(() => {
      // Another listener cancelled the default action after the owner had accepted.
      const element = dialogRef.current;
      if (element?.open && !isOpen()) closeDialog(element, restoreFocusRef.current);
    }, 0);
    return true;
  };
  const onCloseCommand = useEventCallback(() => requestClose(true));

  useEffect(() => {
    if (dialog?.localName !== "dialog") return;
    return listenDialogCommands(dialog, { isOpen, open: requestOpen, close: onCloseCommand });
  }, [dialog, isOpen, requestOpen, onCloseCommand]);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;
    if (open) {
      if (!wasOpenRef.current) {
        if (!mayMoveFocus(busy)) return;
        const activeElement = element.ownerDocument.activeElement;
        const ownerWindow = element.ownerDocument.defaultView;
        restoreFocusRef.current =
          ownerWindow && activeElement instanceof ownerWindow.HTMLElement ? activeElement : null;
      }
      wasOpenRef.current = true;
      if (!element.open && typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
      return;
    }
    if (!wasOpenRef.current) return;
    wasOpenRef.current = false;
    // A native close in progress also restores focus.
    if (!nativeCloseRef.current) closeDialog(element, restoreFocusRef.current);
  }, [open, busy]);

  const props = {
    ref: composedRef,
    onCancel(event: SyntheticEvent<HTMLDialogElement>) {
      // React bubbles a nested dialog's cancel through the tree; only this dialog's own counts.
      if (event.target !== event.currentTarget) return;
      onCancel?.(event);
      if (event.defaultPrevented) return;
      dismissingRef.current = true;
      // The state owner decides whether the request is accepted; a rejected request must leave
      // the dialog open. Only a browser's own cancel event goes on to close the dialog.
      if (!requestClose(event.nativeEvent.isTrusted)) event.preventDefault();
      queueMicrotask(() => {
        dismissingRef.current = false;
      });
    },
    onClose(event: SyntheticEvent<HTMLDialogElement>) {
      // Likewise a nested dialog's close must not close or refocus this one.
      if (event.target !== event.currentTarget) return;
      // Close events are delivered in a later task. A dialog that is open again belongs to a
      // newer request, so the earlier event has nothing to report.
      if (event.currentTarget.open) return;
      onClose?.(event);
      // A close the owner requested was already applied by the effect above.
      if (!wasOpenRef.current) return;
      if (open && !dismissingRef.current) setOpen(false);
      restoreFocusRef.current?.focus();
    },
  };
  return { dialogRef, props };
}

function closeDialog(element: HTMLDialogElement, restoreFocus: HTMLElement | null) {
  if (element.open && typeof element.close === "function") element.close();
  else element.removeAttribute("open");
  restoreFocus?.focus();
}
