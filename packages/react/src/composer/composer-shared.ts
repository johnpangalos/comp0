import type { RefObject } from "react";
import type { Collection, CollectionItem } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";

export type ComposerAttachmentStatus = "uploading" | "ready" | "error";

export type AttachmentItem = CollectionItem & { status: ComposerAttachmentStatus };

export type ComposerContextValue = {
  value: string;
  setValue: (value: string) => void;
  generating: boolean;
  disabled: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  /** Submits the form through `requestSubmit`, so validation and `onSubmit` run. */
  submit: () => void;
  stop: () => void;
  restoreInputFocus: () => void;
  /** Whether the draft has something to send and every attachment is ready. */
  sendable: boolean;
  accept: string | undefined;
  /** Hands over files from the picker or the clipboard. */
  attach: (files: readonly File[]) => void;
  canAttach: boolean;
  attachments: Collection<AttachmentItem>;
};

export const [ComposerContext, useComposerContext] =
  createRequiredContext<ComposerContextValue>("Composer");
