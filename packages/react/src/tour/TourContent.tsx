import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { DialogContent, type DialogContentProps } from "../dialog/DialogContent.js";
import { placementSurfaceStyle } from "../internal/overlay/placement.js";
import { VisuallyHidden } from "../visually-hidden/VisuallyHidden.js";
import { useTourContext, type TourState } from "./tour-shared.js";

/**
 * The title and description of a step the tour moved to. Focus stays on the button that moved
 * it, and a dialog that is already open is not read again, so the new step has to be said.
 * Opening says nothing here: the dialog itself is read then.
 */
function useStepAnnouncement(
  dialogRef: RefObject<HTMLDialogElement | null>,
  stepIndex: number | undefined,
) {
  const [announcement, setAnnouncement] = useState("");
  const saidStep = useRef<number | undefined>(undefined);
  useEffect(() => {
    const previous = saidStep.current;
    if (previous === stepIndex) return;
    saidStep.current = stepIndex;
    const dialog = dialogRef.current;
    if (previous === undefined || stepIndex === undefined || !dialog) {
      setAnnouncement("");
      return;
    }
    const texts = ["aria-labelledby", "aria-describedby"]
      .flatMap((name) => dialog.getAttribute(name)?.split(" ") ?? [])
      .map((id) => dialog.ownerDocument.getElementById(id)?.textContent?.trim().replace(/\.$/, ""))
      .filter(Boolean);
    if (texts.length === 0) texts.push(dialog.getAttribute("aria-label") ?? "");
    setAnnouncement(`${texts.join(". ")}.`);
  }, [dialogRef, stepIndex]);
  return announcement;
}

export type TourContentProps = Omit<DialogContentProps, "children"> & {
  /** Content for the active step; a function receives the step and its navigation actions. */
  children: ReactNode | ((state: TourState) => ReactNode);
  offset?: number | undefined;
};

export function TourContent({ children, offset, onClose, ref, style, ...props }: TourContentProps) {
  const tour = useTourContext("TourContent");
  const state = tour.state;
  const content = state && (typeof children === "function" ? children(state) : children);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const composedRef = useComposedRefs(ref, dialogRef);
  const announcement = useStepAnnouncement(dialogRef, state?.stepIndex);

  return (
    <DialogContent
      data-comp0="tour-content"
      {...props}
      ref={composedRef}
      style={placementSurfaceStyle(
        state?.step.placement ?? "bottom",
        offset,
        tour.triggerId,
        style,
      )}
      data-step={state?.stepIndex}
      data-target={state?.step.target}
      data-first={dataAttr(state?.first)}
      data-last={dataAttr(state?.last)}
      onClose={(event) => {
        onClose?.(event);
        queueMicrotask(() => tour.focusTrigger());
      }}
    >
      {content}
      {state && <VisuallyHidden aria-live="polite">{announcement}</VisuallyHidden>}
    </DialogContent>
  );
}
