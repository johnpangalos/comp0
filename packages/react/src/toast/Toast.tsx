import { type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  ToastItemContext,
  useOptionalToastRegionContext,
  type ToastRecord,
} from "./toast-shared.js";

export type ToastProps = ComponentProps<"div"> &
  AsProp & {
    toast: ToastRecord;
  };

export function Toast({ as, children, ref, toast, ...props }: ToastProps) {
  const collection = useOptionalToastRegionContext()?.collection;
  const id = toast.id;
  // Registering from the ref keeps a new toast to one commit.
  const register = (element: HTMLElement | null) => {
    if (!element || !collection) return;
    collection.register({ key: id, textValue: "", element });
    return () => {
      collection.unregister(id, element);
    };
  };
  const composedRef = useComposedRefs<HTMLDivElement>(register, ref);
  let role = props.role;
  if (role === undefined) role = toast.kind === "alert" ? "alert" : "status";
  // The element carries its live-region role and content in the same commit;
  // browsers announce that reliably for toasts appended one at a time.
  const Part = partElement(as, "div");
  return (
    <ToastItemContext value={{ toast }}>
      <Part data-comp0="toast" {...props} ref={composedRef} role={role} data-kind={toast.kind}>
        {children ?? toast.content}
      </Part>
    </ToastItemContext>
  );
}
