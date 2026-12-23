import { type ComponentProps, type FocusEvent } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { Button, type ButtonProps } from "../button/Button.js";
import { useCollectionFocusRecovery } from "../internal/collection-focus-recovery.js";
import { createRequiredContext } from "../internal/context.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useComposerContext, type ComposerAttachmentStatus } from "./composer-shared.js";

type AttachmentsContextValue = {
  remove: (value: string) => void;
  recovery: ReturnType<typeof useCollectionFocusRecovery>;
};

const [AttachmentsContext, useAttachmentsContext] =
  createRequiredContext<AttachmentsContextValue>("ComposerAttachments");

const [AttachmentContext, useAttachmentContext] =
  createRequiredContext<string>("ComposerAttachment");

export type ComposerAttachmentsProps = ComponentProps<"ul"> &
  AsProp & {
    /** The user removed a file. Take it off your list and cancel its upload. */
    onRemove?: ((value: string) => void) | undefined;
  };

/**
 * The files in the draft. Name it with `aria-label`. After a file is removed, focus moves
 * to the next file's remove button, or to the input once none is left.
 */
export function ComposerAttachments({ as, onRemove, ...props }: ComposerAttachmentsProps) {
  const { attachments, inputRef } = useComposerContext("ComposerAttachments");
  const recovery = useCollectionFocusRecovery(
    attachments,
    (key) => {
      const item = attachments.get(key)?.element;
      const remove = item?.querySelector<HTMLElement>("[data-comp0=composer-attachment-remove]");
      (remove ?? inputRef.current)?.focus();
    },
    () => inputRef.current?.focus(),
  );

  const Part = partElement(as, "ul");
  return (
    <AttachmentsContext value={{ remove: (value) => onRemove?.(value), recovery }}>
      <Part data-comp0="composer-attachments" {...props} />
    </AttachmentsContext>
  );
}

export type ComposerAttachmentProps = Omit<ComponentProps<"li">, "value"> &
  AsProp & {
    /** Identifies the file; `onRemove` receives it. */
    value: string;
    /** Sending waits until every file is `ready`. Defaults to `ready`. */
    status?: ComposerAttachmentStatus | undefined;
  };

/** One file. Show its name, and while it uploads or after it fails, say so in words. */
export function ComposerAttachment({
  as,
  value,
  status = "ready",
  onFocus,
  onBlur,
  ref,
  ...props
}: ComposerAttachmentProps) {
  const { attachments } = useComposerContext("ComposerAttachment");
  const { recovery } = useAttachmentsContext("ComposerAttachment");
  const itemRef = useComposedRefs<HTMLLIElement>(ref, (element) => {
    if (!element) return;
    attachments.register({ key: value, textValue: "", element, status });
    return () => {
      attachments.unregister(value, element);
    };
  });

  const Part = partElement(as, "li");
  return (
    <AttachmentContext value={value}>
      <Part
        data-comp0="composer-attachment"
        {...props}
        ref={itemRef}
        aria-busy={status === "uploading" || undefined}
        data-busy={dataAttr(status === "uploading")}
        data-status={status}
        data-value={value}
        onFocus={(event: FocusEvent<HTMLLIElement>) => {
          onFocus?.(event);
          recovery.onFocus(event);
        }}
        onBlur={(event: FocusEvent<HTMLLIElement>) => {
          onBlur?.(event);
          recovery.onBlur(event);
        }}
      />
    </AttachmentContext>
  );
}

export type ComposerAttachmentRemoveProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

/** Removes the file. Name the file in its label, such as "Remove plan.pdf". */
export function ComposerAttachmentRemove({ onClick, ...props }: ComposerAttachmentRemoveProps) {
  const { remove } = useAttachmentsContext("ComposerAttachmentRemove");
  const value = useAttachmentContext("ComposerAttachmentRemove");
  return (
    <Button
      {...props}
      data-comp0="composer-attachment-remove"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) remove(value);
      }}
    />
  );
}
