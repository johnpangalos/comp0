import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { composeRefs, dataAttr } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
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
  const [element, setElement] = useState<HTMLElement | null>(null);
  const gesture = useRef<{ pointerId: number; x: number; y: number; dragging: boolean } | null>(
    null,
  );
  const suppressClick = useRef(false);
  useConnectPort(
    { value, label, kind, card: card.value, cardLabel: card.label, direction: "output", disabled },
    element,
    element,
  );
  const destinations = (context.byOutput.get(value) ?? []).map((connection) => {
    const input = context.inputs.get(connection.to);
    return input ? portLabel(input) : connection.to;
  });
  let description = "Not connected.";
  if (destinations.length > 0) description = `Connected to ${destinations.join(", ")}.`;

  // Pointer capture keeps events on the output, including over an input.
  function inputAt(event: PointerEvent<HTMLButtonElement>) {
    const target = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY);
    if (!target) return;
    // Drop on the visible socket, not on its source selector or disconnect button.
    return context.ports.find(
      (port) =>
        port.direction === "input" &&
        port.anchor.contains(target) &&
        !port.anchor.matches(":disabled"),
    );
  }

  const Part = partElement(as, "button");
  return (
    <>
      <Part
        data-comp0="connect-output"
        {...props}
        ref={composeRefs(ref, setElement)}
        type={as === undefined || as === "button" ? (props.type ?? "button") : undefined}
        value={value}
        disabled={disabled}
        aria-label={props["aria-label"] ?? `${card.label}: ${label} output (${kind})`}
        aria-describedby={[props["aria-describedby"], descriptionId, context.instructionsId]
          .filter(Boolean)
          .join(" ")}
        aria-pressed={context.selectedOutput === value}
        data-connected={dataAttr(destinations.length > 0)}
        data-selected={dataAttr(context.selectedOutput === value)}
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
            if (context.selectedOutput !== value) context.selectOutput(value);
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
          if (context.selectedOutput !== value) return;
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
