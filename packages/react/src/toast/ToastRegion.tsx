import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useCollection } from "@comp0/core";
import { mayMoveFocus, useBusy } from "../internal/busy.js";
import { focusableWithin } from "../internal/focusable.js";
import { useOverlaySurface } from "../internal/overlay/index.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  ToastRegionContext,
  useToastContext,
  useToastQueueContext,
  type ToastRecord,
} from "./toast-shared.js";

function ignoreOpenChange() {
  // The region is shown for as long as it is mounted; nothing outside owns its open state.
}

type QueuedToastProps = { toast: ToastRecord; render: (toast: ToastRecord) => ReactNode };

/** Memoized so adding or dismissing one toast does not render the others again. */
const QueuedToast = memo(function QueuedToast({ toast, render }: QueuedToastProps) {
  return render(toast);
});

export type ToastRegionProps = Omit<ComponentProps<"div">, "children"> &
  AsProp & {
    /** Keep the region rendered while the queue is empty. */
    forceMount?: boolean | undefined;
    /** Renders one Toast per queued record. */
    children: (toast: ToastRecord) => ReactNode;
  };

export function ToastRegion({
  as,
  children,
  forceMount,
  onBlur,
  onFocus,
  onPointerEnter,
  onPointerLeave,
  ref,
  ...props
}: ToastRegionProps) {
  const context = useToastContext("ToastRegion");
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const collection = useCollection();
  const { subscribeDismiss } = context;
  const busy = useBusy();
  useLayoutEffect(() => {
    return subscribeDismiss((id, pending) => {
      // A dismissal that is not the user's own (a streamed or timed call) leaves focus alone.
      if (!mayMoveFocus(busy)) return;
      const toast = collection.get(id)?.element;
      if (!toast?.contains(toast.ownerDocument.activeElement)) return;

      const items = collection.items();
      const index = items.findIndex((item) => item.key === id);
      const neighbors = [...items.slice(index + 1), ...items.slice(0, index).reverse()];
      for (const { key, element } of neighbors) {
        if (pending.has(key) || !element?.isConnected) continue;
        for (const candidate of focusableWithin(element)) {
          candidate.focus();
          if (candidate.ownerDocument.activeElement === candidate) return;
        }
      }
      const restore = restoreFocusRef.current;
      if (restore?.isConnected && !toast.contains(restore)) restore.focus();
    });
  }, [busy, collection, subscribeDismiss]);
  const contextRef = useRef(context);
  const pointerPauseRef = useRef(false);
  const focusPauseRef = useRef(false);
  useLayoutEffect(() => {
    contextRef.current = context;
  }, [context]);
  const toasts = useToastQueueContext("ToastRegion");
  const mounted = Boolean(forceMount || toasts.length > 0);

  // Manual mode keeps the region in the top layer above dialogs without light
  // dismiss; the element only exists while there are toasts, so showing it on
  // mount is enough and unmounting removes it from the top layer.
  const { props: surfaceProps, surfaceRef: regionRef } = useOverlaySurface<HTMLDivElement>({
    popover: "manual",
    id: props.id,
    ref,
    source: { open: mounted, setOpen: ignoreOpenChange },
  });

  useEffect(() => {
    if (!mounted) return;
    return () => {
      if (pointerPauseRef.current) contextRef.current.resume();
      if (focusPauseRef.current) contextRef.current.resume();
      pointerPauseRef.current = false;
      focusPauseRef.current = false;
    };
  }, [mounted]);

  const Part = partElement(as, "div");
  const region = mounted && (
    <ToastRegionContext value={{ collection }}>
      <Part
        data-comp0="toast-region"
        {...props}
        {...surfaceProps}
        // The region only exists while mounted, so an open marker would carry no information.
        data-open={undefined}
        role={props.role ?? "region"}
        aria-label={props["aria-label"] ?? "Notifications"}
        onPointerEnter={(event: PointerEvent<HTMLDivElement>) => {
          onPointerEnter?.(event);
          if (event.defaultPrevented || pointerPauseRef.current) return;
          pointerPauseRef.current = true;
          context.pause();
        }}
        onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
          onPointerLeave?.(event);
          if (event.defaultPrevented || !pointerPauseRef.current) return;
          pointerPauseRef.current = false;
          context.resume();
        }}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          if (event.defaultPrevented) return;
          const from = event.relatedTarget as HTMLElement | null;
          // Focus moves inside the region keep the existing pause.
          if (from && regionRef.current?.contains(from)) return;
          if (from) restoreFocusRef.current = from;
          if (focusPauseRef.current) return;
          focusPauseRef.current = true;
          context.pause();
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          onBlur?.(event);
          if (event.defaultPrevented) return;
          const to = event.relatedTarget as Node | null;
          if (to && regionRef.current?.contains(to)) return;
          if (!focusPauseRef.current) return;
          focusPauseRef.current = false;
          context.resume();
        }}
      >
        {toasts.map((toast) => (
          <QueuedToast key={toast.id} toast={toast} render={children} />
        ))}
      </Part>
    </ToastRegionContext>
  );
  // NVDA says nothing for a status that arrives with its text already in it, unless it arrives
  // inside a live region that was there before. So this one stays while the queue is empty.
  // An alert is announced on its own, and a second time from in here unless this is off.
  const live = toasts.at(-1)?.kind === "alert" ? "off" : "polite";
  return (
    <div aria-live={live} style={{ display: "contents" }}>
      {region}
    </div>
  );
}
