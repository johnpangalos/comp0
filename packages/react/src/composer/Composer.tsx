import { useRef, useSyncExternalStore, type ComponentProps, type SubmitEvent } from "react";
import { composeRefs, dataAttr, useCollection, useControllableState } from "@comp0/core";
import { acceptedFileTypes, acceptsFile } from "../internal/accept-files.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { ComposerContext, type AttachmentItem } from "./composer-shared.js";

function attachmentState(items: readonly AttachmentItem[]) {
  if (items.length === 0) return "none";
  return items.every((item) => item.status === "ready") ? "ready" : "waiting";
}

export type ComposerProps = Omit<ComponentProps<"form">, "accept" | "defaultValue" | "onChange"> &
  AsProp & {
    value?: string | undefined;
    defaultValue?: string | undefined;
    /** Receives the next draft text rather than a DOM ChangeEvent. */
    onChange?: ((value: string) => void) | undefined;
    /**
     * Called with the draft when the user sends a message, by Enter or the send
     * control. The draft is empty only when files are attached, and it is cleared
     * afterwards. This is not the form's
     * `onSubmit`, which still receives the native submit event first.
     */
    onSend?: ((value: string) => void) | undefined;
    /** Called when the user asks to stop the response being generated. */
    onStop?: (() => void) | undefined;
    /** True while a response is being generated: sending pauses and the stop control appears. */
    generating?: boolean | undefined;
    disabled?: boolean | undefined;
    /**
     * Called with files the user pastes into the input or picks with ComposerAttach. Add
     * them to your own list and render a ComposerAttachment for each.
     */
    onAttach?: ((files: File[]) => void) | undefined;
    /** Called with pasted or picked files that do not match `accept`. */
    onAttachRejected?: ((files: File[]) => void) | undefined;
    /** Comma-separated MIME types, wildcards, or file extensions that may be attached. */
    accept?: string | undefined;
  };

/**
 * The message input of a chat surface: a native form around a textarea. Enter
 * sends, Shift+Enter inserts a newline, and Enter confirming an IME composition
 * never sends. Focus returns to the textarea after sending or stopping. Sending waits
 * while an attachment is uploading or has failed.
 */
export function Composer({
  as,
  value: valueProp,
  defaultValue = "",
  onChange,
  onSend,
  onStop,
  generating = false,
  disabled = false,
  onAttach,
  onAttachRejected,
  accept,
  onSubmit,
  ref,
  ...props
}: ComposerProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange,
  });

  const attachments = useCollection<AttachmentItem>();
  const attached = useSyncExternalStore(
    attachments.subscribe,
    () => attachmentState(attachments.items()),
    () => "none",
  );
  const sendable = attached !== "waiting" && (value.trim() !== "" || attached === "ready");

  const attach = (files: readonly File[]) => {
    if (disabled || files.length === 0) return;
    const types = acceptedFileTypes(accept);
    const accepted = files.filter((file) => acceptsFile(file, types));
    const rejected = files.filter((file) => !acceptsFile(file, types));
    if (accepted.length > 0) onAttach?.(accepted);
    if (rejected.length > 0) onAttachRejected?.(rejected);
  };

  const submit = () => formRef.current?.requestSubmit();
  const stop = () => {
    onStop?.();
    inputRef.current?.focus();
  };
  const restoreInputFocus = () => {
    const input = inputRef.current;
    if (input && input.ownerDocument.activeElement === input.ownerDocument.body) input.focus();
  };

  const Part = partElement(as, "form");
  return (
    <ComposerContext
      value={{
        value,
        setValue,
        generating,
        disabled,
        inputRef,
        submit,
        stop,
        restoreInputFocus,
        sendable,
        accept,
        attach,
        canAttach: onAttach !== undefined,
        attachments,
      }}
    >
      <Part
        data-comp0="composer"
        {...props}
        ref={composeRefs(ref, formRef)}
        data-generating={dataAttr(generating)}
        data-disabled={dataAttr(disabled)}
        onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
          onSubmit?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          if (disabled || generating || !sendable) return;
          onSend?.(value);
          setValue("");
          inputRef.current?.focus();
        }}
      />
    </ComposerContext>
  );
}
