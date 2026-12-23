import { Fragment, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { dataAttr } from "@comp0/core";
import { useModalDialog } from "../internal/overlay/modal-dialog.js";
import { useRequiredDialogContext } from "../internal/overlay/context.js";
import {
  SurfaceNameContext,
  useSurfaceName,
  useUnnamedWarning,
} from "../internal/overlay/surface-name.js";
import {
  useUnmountOnClose,
  type UnmountOnCloseProps,
} from "../internal/overlay/unmount-on-close.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type DialogContentProps = Omit<ComponentProps<"dialog">, "open"> &
  AsProp &
  UnmountOnCloseProps & {
    /** Render into `document.body` instead of in place. */
    portal?: boolean | undefined;
  };

export function DialogContent({
  as,
  children,
  onCancel,
  onClose,
  portal = true,
  ref,
  unmountOnClose,
  ...props
}: DialogContentProps) {
  const dialog = useRequiredDialogContext("DialogContent");
  const { dialogRef, props: modal } = useModalDialog({
    open: dialog.open,
    setOpen: dialog.setOpen,
    ref,
    onCancel,
    onClose,
  });
  const mounted = useUnmountOnClose(unmountOnClose && as !== Fragment, dialog.open, dialogRef);
  const id = props.id ?? dialog.contentId;
  const name = useSurfaceName(id, props);
  useUnnamedWarning("DialogContent", "DialogTitle", dialog.open, name);

  const Part = partElement(as, "dialog");
  const content = (
    <SurfaceNameContext value={name.context}>
      <Part
        data-comp0="dialog-content"
        {...props}
        {...modal}
        {...name.attributes}
        id={id}
        role={props.role ?? "dialog"}
        aria-modal={props["aria-modal"] ?? true}
        data-open={dataAttr(dialog.open)}
      >
        {mounted && children}
      </Part>
    </SurfaceNameContext>
  );

  if (!portal || typeof document === "undefined") return content;
  return createPortal(content, document.body);
}
