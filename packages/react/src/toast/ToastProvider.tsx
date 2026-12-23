import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ToastContext,
  ToastQueueContext,
  type ToastContextValue,
  type ToastOptions,
  type ToastRecord,
} from "./toast-shared.js";

type ToastTimer = {
  /** Active window.setTimeout handle, or null while paused. */
  handle: number | null;
  /** Timestamp the running timer fires at; meaningless while paused. */
  expiresAt: number;
  /** Milliseconds left when the timer last paused. */
  remaining: number;
};

export type ToastProviderProps = {
  children?: ReactNode | undefined;
};

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const baseId = useId();
  const nextToastNumber = useRef(0);
  const timers = useRef(new Map<string, ToastTimer>());
  const queued = useRef(new Set<string>());
  const pauseCount = useRef(0);
  const pending = useRef(new Set<string>());
  const dismissListeners = useRef(new Set<(id: string, pending: ReadonlySet<string>) => void>());
  useLayoutEffect(() => {
    const present = new Set(toasts.map((toast) => toast.id));
    for (const id of pending.current) {
      if (!present.has(id)) pending.current.delete(id);
    }
  }, [toasts]);
  // Stable so regions can keep their subscription across queue updates.
  const subscribeDismiss = useCallback(
    (listener: (id: string, pending: ReadonlySet<string>) => void) => {
      const listeners = dismissListeners.current;
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    [],
  );

  const stopTimer = (id: string) => {
    const timer = timers.current.get(id);
    if (timer && timer.handle !== null) window.clearTimeout(timer.handle);
    timers.current.delete(id);
  };

  const dismiss = (id: string) => {
    stopTimer(id);
    queued.current.delete(id);
    if (pending.current.has(id)) return;
    pending.current.add(id);
    for (const listener of dismissListeners.current) listener(id, pending.current);
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  };

  const startTimer = (id: string, duration: number) => {
    if (typeof window === "undefined") return;
    const handle = window.setTimeout(() => dismiss(id), duration);
    timers.current.set(id, { expiresAt: Date.now() + duration, handle, remaining: duration });
  };

  /** Starts a full timeout, held while a pause is active; null leaves the toast without one. */
  const scheduleDismiss = (id: string, timeout: number | null) => {
    if (timeout === null) return;
    if (pauseCount.current > 0) {
      timers.current.set(id, { expiresAt: 0, handle: null, remaining: timeout });
    } else {
      startTimer(id, timeout);
    }
  };

  const notify = (content: ReactNode, options?: ToastOptions) => {
    const kind = options?.kind ?? "status";
    let timeout = options?.timeout;
    if (timeout === undefined) timeout = 6000;
    nextToastNumber.current += 1;
    const id = `${baseId}toast-${nextToastNumber.current}`;
    setToasts((previous) => [...previous, { content, id, kind, timeout }]);
    queued.current.add(id);
    scheduleDismiss(id, timeout);
    return id;
  };

  const update = (id: string, content: ReactNode, options?: ToastOptions) => {
    // The toast may have been dismissed before the work it reports on finished.
    if (!queued.current.has(id)) return;
    const { kind, timeout } = options ?? {};
    setToasts((previous) =>
      previous.map((toast) => {
        if (toast.id !== id) return toast;
        return {
          ...toast,
          content,
          kind: kind ?? toast.kind,
          timeout: timeout === undefined ? toast.timeout : timeout,
        };
      }),
    );
    if (timeout === undefined) return;
    stopTimer(id);
    scheduleDismiss(id, timeout);
  };

  const pause = () => {
    pauseCount.current += 1;
    if (pauseCount.current !== 1) return;
    for (const timer of timers.current.values()) {
      if (timer.handle === null) continue;
      window.clearTimeout(timer.handle);
      timer.handle = null;
      timer.remaining = Math.max(0, timer.expiresAt - Date.now());
    }
  };

  const resume = () => {
    pauseCount.current = Math.max(0, pauseCount.current - 1);
    if (pauseCount.current !== 0) return;
    for (const [id, timer] of timers.current) {
      if (timer.handle === null) startTimer(id, timer.remaining);
    }
  };

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) {
        if (timer.handle !== null) window.clearTimeout(timer.handle);
      }
      activeTimers.clear();
    };
  }, []);

  const context: ToastContextValue = { dismiss, notify, pause, resume, subscribeDismiss, update };
  return (
    <ToastContext value={context}>
      <ToastQueueContext value={toasts}>{children}</ToastQueueContext>
    </ToastContext>
  );
}
