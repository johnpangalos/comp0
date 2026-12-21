import { useCollectionBatch } from "../internal/collection-batch.js";
import { useId, useLayoutEffect, useState, type ComponentProps, type KeyboardEvent } from "react";
import { useCollection, useComposedRefs, useControllableState } from "@comp0/core";
import { useWarnOnce, type Warn } from "../internal/dev.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreSelector, useValueStore, type ValueStore } from "../internal/value-store.js";
import {
  buildConnectionIndex,
  buildPortDirectory,
  compatiblePorts,
  ConnectContext,
  createConnectDrag,
  EMPTY_PORT_DIRECTORY,
  portLabel,
  type ConnectConnection,
  type ConnectPort,
} from "./connect-shared.js";
import { visuallyHiddenStyle } from "../visually-hidden/visually-hidden-shared.js";

function ConnectLiveRegion({ announcement }: { announcement: ValueStore<string> }) {
  const message = useStoreSelector(announcement, (value) => value);
  return (
    <output aria-live="polite" aria-atomic="true" style={visuallyHiddenStyle}>
      {message}
    </output>
  );
}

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
  const elementStore = useValueStore<HTMLElement | null>(null);
  const [requestedConnections, setConnections] = useControllableState<readonly ConnectConnection[]>(
    {
      value,
      defaultValue: defaultValue ?? [],
      onChange,
    },
  );
  const connections = validConnections(warn, requestedConnections);
  const index = buildConnectionIndex(connections);
  const connectionStore = useValueStore(index);
  // Publish only committed values. Controlled updates keep the same context and
  // subscriptions, including when a parent rejects an edit.
  useLayoutEffect(() => {
    connectionStore.set(index);
  }, [connectionStore, index]);
  const controlled = value !== undefined;
  const schedule = useCollectionBatch();
  const portCollection = useCollection<ConnectPort>();
  const cards = useCollection();
  const directory = useValueStore(EMPTY_PORT_DIRECTORY);
  const selectedPort = useValueStore<ConnectPort | null>(null);
  const [drag] = useState(createConnectDrag);
  const announcement = useValueStore("");

  const setSelected = (next: ConnectPort | null) => {
    selectedPort.set(next);
    const active = drag.get();
    if (active && (active.output !== next || next === null)) drag.set(null);
  };

  // Ports register in their own refs/layout effects, which run before this one, so the list is
  // read once here and then kept current by the collection's batched change notifications.
  useLayoutEffect(() => {
    let active = true;
    const syncPorts = () => {
      if (!active) return;
      const next = buildPortDirectory(portCollection.items());
      directory.set(next);
      const selected = selectedPort.get();
      if (selected && (next.outputs.get(selected.value) !== selected || selected.disabled)) {
        selectedPort.set(null);
        drag.set(null);
      }
    };
    syncPorts();
    const unsubscribe = portCollection.subscribe(() => schedule(syncPorts));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [directory, drag, portCollection, schedule, selectedPort]);

  const currentSelectedOutput = () => {
    const selected = selectedPort.get();
    if (!selected || selected.disabled) return null;
    if (directory.get().outputs.get(selected.value) !== selected) return null;
    return selected;
  };

  function cancel() {
    const output = currentSelectedOutput();
    setSelected(null);
    announcement.set("Connection cancelled.");
    output?.element.focus();
  }

  function selectOutput(outputValue: string) {
    const selected = currentSelectedOutput();
    if (selected?.value === outputValue) {
      cancel();
      return;
    }
    const output = directory.get().outputs.get(outputValue);
    if (!output || output.disabled) return;
    setSelected(output);
    announcement.set(
      `${portLabel(output)} selected. Choose a matching input, or press Escape to cancel.`,
    );
  }

  function connect(from: string, to: string) {
    const { outputs, inputs } = directory.get();
    const output = outputs.get(from);
    const input = inputs.get(to);
    if (!output || !input || !compatiblePorts(output, input)) {
      announcement.set(
        "These ports cannot be connected. Choose matching types on different cards.",
      );
      return;
    }
    const current = connectionStore.get().connections;
    setConnections([...current.filter((connection) => connection.to !== to), { from, to }]);
    setSelected(null);
    let action = "Connected";
    if (controlled) action = "Requested connection from";
    announcement.set(`${action} ${portLabel(output)} to ${portLabel(input)}.`);
  }

  function disconnect(to: string) {
    setSelected(null);
    const current = connectionStore.get().connections;
    setConnections(current.filter((connection) => connection.to !== to));
    const input = directory.get().inputs.get(to);
    let action = "Disconnected";
    if (controlled) action = "Requested disconnection of";
    announcement.set(`${action} ${input ? portLabel(input) : to}.`);
  }

  const rootRef = useComposedRefs(ref, (node: HTMLElement | null) => {
    elementStore.set(node);
  });

  const Part = partElement(as, "div");
  return (
    <ConnectContext
      value={{
        instructionsId,
        connections: connectionStore,
        directory,
        selectedPort,
        drag,
        element: elementStore,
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
        ref={rootRef}
        role={props.role ?? "group"}
        style={{ position: "relative", ...props.style }}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== "Escape" || currentSelectedOutput() === null)
            return;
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
          <ConnectLiveRegion announcement={announcement} />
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
