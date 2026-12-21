import {
  useId,
  useState,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreSelector } from "../internal/value-store.js";
import {
  compatiblePorts,
  connectPortKey,
  portLabel,
  useConnectCardContext,
  useConnectContext,
  useConnectPort,
} from "./connect-shared.js";
import { visuallyHiddenStyle } from "../visually-hidden/visually-hidden-shared.js";

export type ConnectOutputProps = Omit<ComponentProps<"button">, "value"> &
  AsProp & {
    value: string;
    label: string;
    kind: string;
  };

export function ConnectOutput({
  as,
  value,
  label,
  kind,
  disabled: disabledProp = false,
  onClick,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  ref,
  ...props
}: ConnectOutputProps) {
  const context = useConnectContext("ConnectOutput");
  const descriptionId = useId();
  const card = useConnectCardContext("ConnectOutput");
  const disabled = disabledProp || card.disabled;
  const gesture = useRef<{ pointerId: number; x: number; y: number; dragging: boolean } | null>(
    null,
  );
  const suppressClick = useRef(false);
  const [element, setElement] = useState<HTMLElement | null>(null);
  useConnectPort(
    {
      value,
      label,
      kind,
      card: card.value,
      cardLabel: card.label,
      direction: "output",
      disabled,
    },
    element,
    null,
  );
  const selected = useStoreSelector(context.selectedPort, (port) => {
    if (!port || port.value !== value || port.disabled) return false;
    return context.directory.get().outputs.get(value) === port;
  });
  const subscribeDescription = (listener: () => void) => {
    const unsubConn = context.connections.subscribe(listener);
    const unsubDir = context.directory.subscribe(listener);
    return () => {
      unsubConn();
      unsubDir();
    };
  };
  const readDescription = () => {
    const list = context.connections.get().byOutput.get(value);
    if (!list || list.length === 0) return "Not connected.";
    const { inputs } = context.directory.get();
    const names: string[] = [];
    for (let i = 0; i < list.length; i += 1) {
      const to = list[i]!.to;
      const input = inputs.get(to);
      names.push(input ? portLabel(input) : to);
    }
    return `Connected to ${names.join(", ")}.`;
  };
  const description = useSyncExternalStore(subscribeDescription, readDescription, readDescription);
  const connected = description !== "Not connected.";
  const outputRef = useComposedRefs(ref, setElement);

  // Pointer capture keeps events on the output, including over an input.
  function inputAt(event: PointerEvent<HTMLButtonElement>) {
    const target = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY);
    if (!target) return;
    // Drop on the visible socket, not on its source selector or disconnect button.
    const { inputByAnchor } = context.directory.get();
    for (let node: Element | null = target; node; node = node.parentElement) {
      const port = inputByAnchor.get(node);
      if (port && !port.anchor.matches(":disabled")) return port;
    }
  }

  const Part = partElement(as, "button");
  return (
    <>
      <Part
        data-comp0="connect-output"
        {...props}
        ref={outputRef}
        type={as === undefined || as === "button" ? (props.type ?? "button") : undefined}
        value={value}
        disabled={disabled}
        aria-label={props["aria-label"] ?? `${card.label}: ${label} output (${kind})`}
        aria-describedby={[props["aria-describedby"], descriptionId, context.instructionsId]
          .filter(Boolean)
          .join(" ")}
        aria-pressed={selected}
        data-connected={dataAttr(connected)}
        data-selected={dataAttr(selected)}
        style={{ touchAction: "none", ...props.style }}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          const suppressed = suppressClick.current && event.detail > 0;
          suppressClick.current = false;
          if (event.defaultPrevented || suppressed) return;
          context.selectOutput(value);
        }}
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerDown?.(event);
          if (event.defaultPrevented || event.button !== 0 || !event.isPrimary) return;
          suppressClick.current = false;
          gesture.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            dragging: false,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerMove?.(event);
          const current = gesture.current;
          if (event.defaultPrevented || !current || current.pointerId !== event.pointerId) return;
          const output = context.portCollection.get(connectPortKey("output", value));
          if (!output || output.disabled) return;
          if (!current.dragging) {
            const dragThreshold = event.pointerType === "touch" ? 10 : 4;
            if (Math.hypot(event.clientX - current.x, event.clientY - current.y) < dragThreshold)
              return;
            current.dragging = true;
            if (context.selectedPort.get()?.value !== value) context.selectOutput(value);
          } else if (context.drag.get()?.output !== output) {
            // Escape ended this drag while the pointer was still captured.
            return;
          }
          const input = inputAt(event);
          context.drag.set({
            output,
            target: input && compatiblePorts(output, input) ? input : null,
            x: event.clientX,
            y: event.clientY,
          });
        }}
        onPointerUp={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerUp?.(event);
          const current = gesture.current;
          if (!current || current.pointerId !== event.pointerId) return;
          gesture.current = null;
          if (current.dragging) context.drag.set(null);
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
          if (event.defaultPrevented) return;
          if (!current.dragging) {
            // The captured pointer sends the click here even when the release is off the
            // output; releasing outside aborts the press (WCAG 2.5.2 Pointer Cancellation).
            // The box is inclusive so a release on the border pixel still activates.
            const box = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < box.left ||
              event.clientX > box.right ||
              event.clientY < box.top ||
              event.clientY > box.bottom
            )
              suppressClick.current = true;
            return;
          }
          suppressClick.current = true;
          if (context.selectedPort.get()?.value !== value) return;
          const input = inputAt(event);
          if (input) context.connect(value, input.value);
          else context.cancel();
        }}
        onLostPointerCapture={(event: PointerEvent<HTMLButtonElement>) => {
          onLostPointerCapture?.(event);
          const current = gesture.current;
          if (!current || current.pointerId !== event.pointerId) return;
          gesture.current = null;
          if (current.dragging) context.cancel();
        }}
        onPointerCancel={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerCancel?.(event);
          if (gesture.current?.pointerId !== event.pointerId) return;
          gesture.current = null;
          suppressClick.current = true;
          context.cancel();
        }}
      />
      <span id={descriptionId} style={visuallyHiddenStyle}>
        {description}
      </span>
    </>
  );
}
