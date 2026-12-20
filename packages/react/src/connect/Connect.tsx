import { useCollectionBatch } from "../internal/collection-batch.js";
import { useId, useLayoutEffect, useState, type ComponentProps, type KeyboardEvent } from "react";
import { composeRefs, useCollection, useControllableState } from "@comp0/core";
import { useWarnOnce, type Warn } from "../internal/dev.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  ConnectContext,
  compatiblePorts,
  createConnectDrag,
  portLabel,
  type ConnectConnection,
  type ConnectPort,
} from "./connect-shared.js";
import { visuallyHiddenStyle } from "../visually-hidden/visually-hidden-shared.js";

export type ConnectProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue"> &
  AsProp & {
    value?: readonly ConnectConnection[];
    defaultValue?: readonly ConnectConnection[];
    onChange?: (connections: readonly ConnectConnection[]) => void;
  };

export function Connect({
  as,
  value,
  defaultValue,
  onChange,
  children,
  onKeyDown,
  ref,
  ...props
}: ConnectProps) {
  const warn = useWarnOnce();
  const instructionsId = useId();
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [requestedConnections, setConnections] = useControllableState<readonly ConnectConnection[]>(
    {
      value,
      defaultValue: defaultValue ?? [],
      onChange,
    },
  );
  const connections = validConnections(warn, requestedConnections);
  const schedule = useCollectionBatch();
  const portCollection = useCollection<ConnectPort>();
  const cards = useCollection();
  const [ports, setPorts] = useState<readonly ConnectPort[]>([]);
  const [selectedPort, setSelectedPort] = useState<ConnectPort | null>(null);
  const [drag] = useState(createConnectDrag);
  const [announcement, setAnnouncement] = useState("");

  // Ports register in their own layout effects, which run before this one, so the list is read
  // once here and then kept current by the collection's change notifications.
  useLayoutEffect(() => {
    const syncPorts = () => setPorts(portCollection.items());
    syncPorts();
    return portCollection.subscribe(() => schedule(syncPorts));
  }, [portCollection, schedule]);

  const inputs = new Map<string, ConnectPort>();
  const outputs = new Map<string, ConnectPort>();
  for (const port of ports) {
    if (port.direction === "input") inputs.set(port.value, port);
    else outputs.set(port.value, port);
  }
  const byInput = new Map(connections.map((connection) => [connection.to, connection]));
  const byOutput = new Map<string, ConnectConnection[]>();
  for (const connection of connections) {
    const group = byOutput.get(connection.from);
    if (group) group.push(connection);
    else byOutput.set(connection.from, [connection]);
  }
  let selectedOutput: string | null = null;
  if (selectedPort && outputs.get(selectedPort.value) === selectedPort && !selectedPort.disabled) {
    selectedOutput = selectedPort.value;
  }

  useLayoutEffect(() => {
    const active = drag.get();
    if (active && (active.output !== selectedPort || selectedOutput === null)) drag.set(null);
  }, [drag, selectedPort, selectedOutput]);

  function cancel() {
    const output = selectedOutput === null ? undefined : outputs.get(selectedOutput);
    setSelectedPort(null);
    setAnnouncement("Connection cancelled.");
    output?.element.focus();
  }

  function selectOutput(outputValue: string) {
    if (selectedOutput === outputValue) {
      cancel();
      return;
    }
    const output = outputs.get(outputValue);
    if (!output || output.disabled) return;
    setSelectedPort(output);
    setAnnouncement(
      `${portLabel(output)} selected. Choose a matching input, or press Escape to cancel.`,
    );
  }

  function connect(from: string, to: string) {
    const output = outputs.get(from);
    const input = inputs.get(to);
    if (!output || !input || !compatiblePorts(output, input)) {
      setAnnouncement("These ports cannot be connected. Choose matching types on different cards.");
      return;
    }
    setConnections([...connections.filter((connection) => connection.to !== to), { from, to }]);
    setSelectedPort(null);
    let action = "Connected";
    if (value !== undefined) action = "Requested connection from";
    setAnnouncement(`${action} ${portLabel(output)} to ${portLabel(input)}.`);
  }

  function disconnect(to: string) {
    setSelectedPort(null);
    setConnections(connections.filter((connection) => connection.to !== to));
    const input = inputs.get(to);
    let action = "Disconnected";
    if (value !== undefined) action = "Requested disconnection of";
    setAnnouncement(`${action} ${input ? portLabel(input) : to}.`);
  }

  const Part = partElement(as, "div");
  return (
    <ConnectContext
      value={{
        instructionsId,
        connections,
        ports,
        inputs,
        outputs,
        byInput,
        byOutput,
        selectedOutput,
        drag,
        element,
        portCollection,
        cards,
        selectOutput,
        connect,
        disconnect,
        cancel,
      }}
    >
      <Part
        data-comp0="connect"
        {...props}
        ref={composeRefs(ref, setElement)}
        role={props.role ?? "group"}
        style={{ position: "relative", ...props.style }}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== "Escape" || selectedOutput === null) return;
          event.preventDefault();
          event.stopPropagation();
          cancel();
        }}
      >
        <>
          <span id={instructionsId} style={visuallyHiddenStyle}>
            Choose an output, then a matching input to connect. Escape cancels. Each input also has
            a source selector. When a card is focused, use Up and Down to visit cards, or Home and
            End for the first and last card.
          </span>
          {children}
          <output aria-live="polite" aria-atomic="true" style={visuallyHiddenStyle}>
            {announcement}
          </output>
        </>
      </Part>
    </ConnectContext>
  );
}

/** Drops connections with an empty endpoint or a second source for the same input. */
function validConnections(warn: Warn, connections: readonly ConnectConnection[]) {
  const connectedInputs = new Set<string>();
  const valid: ConnectConnection[] = [];
  for (const connection of connections) {
    if (!connection.from || !connection.to || connectedInputs.has(connection.to)) {
      warn(
        `Connect:connection:${connection.from}:${connection.to}`,
        `Connect requires nonempty endpoints and one source per input; received ${JSON.stringify(connection)}. It was skipped.`,
      );
      continue;
    }
    connectedInputs.add(connection.to);
    valid.push(connection);
  }
  return valid;
}
