import { useId, useSyncExternalStore, type ComponentProps, type MouseEvent } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreSelector } from "../internal/value-store.js";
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
  const connectionFrom = useStoreSelector(
    context.connections,
    (state) => state.byInput.get(input.value)?.from ?? "",
  );
  const sourceLabel = useStoreSelector(context.directory, (dir) => {
    if (!connectionFrom) return "";
    const source = dir.outputs.get(connectionFrom);
    return source ? portLabel(source) : connectionFrom;
  });
  const subscribeAvailable = (listener: () => void) => {
    const unsubSelected = context.selectedPort.subscribe(listener);
    const unsubDirectory = context.directory.subscribe(listener);
    return () => {
      unsubSelected();
      unsubDirectory();
    };
  };
  const readAvailable = () => {
    const selected = context.selectedPort.get();
    if (!selected || selected.disabled) return false;
    const dir = context.directory.get();
    if (dir.outputs.get(selected.value) !== selected) return false;
    const registeredInput = dir.inputs.get(input.value);
    return Boolean(registeredInput && compatiblePorts(selected, registeredInput));
  };
  const available = useSyncExternalStore(subscribeAvailable, readAvailable, readAvailable);
  const dropTarget = useStoreSelector(context.drag, (active) => {
    if (!active?.target) return false;
    const registeredInput = context.directory.get().inputs.get(input.value);
    return registeredInput !== undefined && active.target === registeredInput;
  });
  let description = "Not connected. Choose an output first, or use the source selector.";
  if (connectionFrom) description = `Connected from ${sourceLabel}.`;
  const triggerRef = useComposedRefs(ref, input.setTrigger);

  const Part = partElement(as, "button");
  return (
    <>
      <Part
        data-comp0="connect-input-trigger"
        {...props}
        ref={triggerRef}
        type={as === undefined || as === "button" ? (props.type ?? "button") : undefined}
        disabled={disabled || input.disabled}
        aria-label={props["aria-label"] ?? `${card.label}: ${input.label} input (${input.kind})`}
        aria-describedby={[props["aria-describedby"], descriptionId].filter(Boolean).join(" ")}
        aria-disabled={!available || undefined}
        data-connected={dataAttr(connectionFrom !== "")}
        data-available={dataAttr(available)}
        data-drop-target={dataAttr(available && dropTarget)}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          const selected = context.selectedPort.get();
          if (event.defaultPrevented || !available || selected === null) return;
          context.connect(selected.value, input.value);
        }}
      />
      <span id={descriptionId} style={visuallyHiddenStyle}>
        {description}
      </span>
    </>
  );
}
