import { useId, useSyncExternalStore, type ComponentProps, type MouseEvent } from "react";
import { composeRefs, dataAttr } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  compatiblePorts,
  portLabel,
  useConnectCardContext,
  useConnectContext,
  useConnectInputContext,
} from "./connect-shared.js";
import { visuallyHiddenStyle } from "../visually-hidden/visually-hidden-shared.js";

export type ConnectInputTriggerProps = ComponentProps<"button"> & AsProp;

export function ConnectInputTrigger({
  as,
  onClick,
  disabled,
  ref,
  ...props
}: ConnectInputTriggerProps) {
  const context = useConnectContext("ConnectInputTrigger");
  const descriptionId = useId();
  const card = useConnectCardContext("ConnectInputTrigger");
  const input = useConnectInputContext("ConnectInputTrigger");
  const connection = context.byInput.get(input.value);
  const source = connection && context.outputs.get(connection.from);
  const selected = context.selectedOutput !== null && context.outputs.get(context.selectedOutput);
  const registeredInput = context.inputs.get(input.value);
  const available = Boolean(
    selected && registeredInput && compatiblePorts(selected, registeredInput),
  );
  const dropTarget = useSyncExternalStore(
    context.drag.subscribe,
    () => context.drag.get()?.target === registeredInput,
    () => false,
  );
  let description = "Not connected. Choose an output first, or use the source selector.";
  if (connection) description = `Connected from ${source ? portLabel(source) : connection.from}.`;

  const Part = partElement(as, "button");
  return (
    <>
      <Part
        data-comp0="connect-input-trigger"
        {...props}
        ref={composeRefs(ref, input.setTrigger)}
        type={as === undefined || as === "button" ? (props.type ?? "button") : undefined}
        disabled={disabled || input.disabled}
        aria-label={props["aria-label"] ?? `${card.label}: ${input.label} input (${input.kind})`}
        aria-describedby={[props["aria-describedby"], descriptionId].filter(Boolean).join(" ")}
        aria-disabled={!available || undefined}
        data-connected={dataAttr(Boolean(connection))}
        data-available={dataAttr(available)}
        data-drop-target={dataAttr(available && dropTarget)}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (event.defaultPrevented || !available || context.selectedOutput === null) return;
          context.connect(context.selectedOutput, input.value);
        }}
      />
      <span id={descriptionId} style={visuallyHiddenStyle}>
        {description}
      </span>
    </>
  );
}
