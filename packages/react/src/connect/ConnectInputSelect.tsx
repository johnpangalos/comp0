import { type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { useStoreSelector } from "../internal/value-store.js";
import {
  compatiblePorts,
  portLabel,
  useConnectCardContext,
  useConnectContext,
  useConnectInputContext,
  type ConnectPort,
} from "./connect-shared.js";

const NO_OUTPUTS: readonly ConnectPort[] = [];

export type ConnectInputSelectProps = Omit<
  ComponentProps<"select">,
  "value" | "defaultValue" | "children" | "multiple"
>;

export function ConnectInputSelect({ onChange, disabled, ref, ...props }: ConnectInputSelectProps) {
  const context = useConnectContext("ConnectInputSelect");
  const card = useConnectCardContext("ConnectInputSelect");
  const input = useConnectInputContext("ConnectInputSelect");
  const registeredInput = useStoreSelector(context.directory, (dir) => dir.inputs.get(input.value));
  const kindOutputs = useStoreSelector(
    context.directory,
    (dir) => dir.outputsByKind.get(input.kind) ?? NO_OUTPUTS,
  );
  const connectionFrom = useStoreSelector(
    context.connections,
    (state) => state.byInput.get(input.value)?.from ?? "",
  );
  const outputs = registeredInput
    ? kindOutputs.filter((port) => compatiblePorts(port, registeredInput))
    : NO_OUTPUTS;
  const selectRef = useComposedRefs(ref, input.setSelect);
  return (
    <select
      data-comp0="connect-input-select"
      {...props}
      ref={selectRef}
      disabled={disabled || input.disabled}
      aria-label={props["aria-label"] ?? `${card.label}: ${input.label} source (${input.kind})`}
      value={connectionFrom}
      onChange={(event) => {
        onChange?.(event);
        if (event.defaultPrevented) return;
        if (event.currentTarget.value === "") context.disconnect(input.value);
        else context.connect(event.currentTarget.value, input.value);
      }}
    >
      <option value="">Not connected</option>
      {connectionFrom !== "" && !outputs.some((output) => output.value === connectionFrom) && (
        <option value={connectionFrom} disabled>
          {connectionFrom} (unavailable)
        </option>
      )}
      {outputs.map((output) => (
        <option key={output.value} value={output.value}>
          {portLabel(output)}
        </option>
      ))}
    </select>
  );
}
