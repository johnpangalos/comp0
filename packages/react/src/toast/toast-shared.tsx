import { type ReactNode } from "react";
import { type Collection } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";

export type ToastKind = "status" | "alert";

export type ToastRecord = {
  id: string;
  content: ReactNode;
  kind: ToastKind;
  /** Milliseconds until auto-dismissal; null keeps the toast until dismissed. */
  timeout: number | null;
};

export type ToastOptions = {
  kind?: ToastKind | undefined;
  /** Milliseconds until auto-dismissal; null keeps the toast until dismissed. Defaults to 6000. */
  timeout?: number | null | undefined;
};

export type ToastContextValue = {
  notify: (content: ReactNode, options?: ToastOptions) => string;
  /** Changes a queued toast in place; options left out keep their value. */
  update: (id: string, content: ReactNode, options?: ToastOptions) => void;
  dismiss: (id: string) => void;
  subscribeDismiss: (listener: (id: string, pending: ReadonlySet<string>) => void) => () => void;
  /** Suspends every auto-dismiss timer; each pause holds until a matching resume. */
  pause: () => void;
  /** Releases one pause; timers restart with their remaining time once all pauses release. */
  resume: () => void;
};

export const [ToastContext, useToastContext] =
  createRequiredContext<ToastContextValue>("ToastProvider");

/** Kept apart from the actions, so a queue change re-renders regions but not every `useToast`. */
export const [ToastQueueContext, useToastQueueContext] =
  createRequiredContext<ToastRecord[]>("ToastProvider");

export type ToastRegionContextValue = {
  /** The rendered toasts in document order, keyed by toast id. */
  collection: Collection;
};

export const [ToastRegionContext, , useOptionalToastRegionContext] =
  createRequiredContext<ToastRegionContextValue>("ToastRegion");

export type ToastItemContextValue = {
  toast: ToastRecord;
};

export const [ToastItemContext, useToastItemContext] =
  createRequiredContext<ToastItemContextValue>("Toast");
