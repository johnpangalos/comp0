import { useLayoutEffect } from "react";
import { type Collection, type CollectionItem } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";
import { useWarnOnce } from "../internal/dev.js";
import { createValueStore, type ValueStore } from "../internal/value-store.js";

export type ConnectConnection = { from: string; to: string };

/** A registered port; `key` is `connectPortKey(direction, value)` so inputs and outputs may share a value. */
export type ConnectPort = CollectionItem & {
  value: string;
  label: string;
  kind: string;
  card: string;
  cardLabel: string;
  direction: "input" | "output";
  disabled: boolean;
  element: HTMLElement;
  /** The element a wire attaches to; the input trigger when there is one, else `element`. */
  anchor: HTMLElement;
};

export type ConnectDrag = {
  output: ConnectPort;
  target: ConnectPort | null;
  x: number;
  y: number;
};

export type PortDirectory = {
  ports: readonly ConnectPort[];
  inputs: ReadonlyMap<string, ConnectPort>;
  outputs: ReadonlyMap<string, ConnectPort>;
  outputsByKind: ReadonlyMap<string, readonly ConnectPort[]>;
  inputByAnchor: WeakMap<Element, ConnectPort>;
};

export const EMPTY_PORT_DIRECTORY: PortDirectory = {
  ports: [],
  inputs: new Map(),
  outputs: new Map(),
  outputsByKind: new Map(),
  inputByAnchor: new WeakMap(),
};

export function buildPortDirectory(ports: readonly ConnectPort[]): PortDirectory {
  const inputs = new Map<string, ConnectPort>();
  const outputs = new Map<string, ConnectPort>();
  const outputsByKind = new Map<string, ConnectPort[]>();
  const inputByAnchor = new WeakMap<Element, ConnectPort>();
  for (let i = 0; i < ports.length; i += 1) {
    const port = ports[i]!;
    if (port.direction === "input") {
      inputs.set(port.value, port);
      inputByAnchor.set(port.anchor, port);
    } else {
      outputs.set(port.value, port);
      const group = outputsByKind.get(port.kind);
      if (group) group.push(port);
      else outputsByKind.set(port.kind, [port]);
    }
  }
  return { ports, inputs, outputs, outputsByKind, inputByAnchor };
}

export type ConnectionIndex = {
  connections: readonly ConnectConnection[];
  byInput: ReadonlyMap<string, ConnectConnection>;
  byOutput: ReadonlyMap<string, readonly ConnectConnection[]>;
};

export function buildConnectionIndex(connections: readonly ConnectConnection[]): ConnectionIndex {
  const byInput = new Map<string, ConnectConnection>();
  const byOutput = new Map<string, ConnectConnection[]>();
  for (let i = 0; i < connections.length; i += 1) {
    const connection = connections[i]!;
    byInput.set(connection.to, connection);
    const group = byOutput.get(connection.from);
    if (group) group.push(connection);
    else byOutput.set(connection.from, [connection]);
  }
  return { connections, byInput, byOutput };
}

// Keep pointer coordinates out of context so moving the wire doesn't render every card.
export function createConnectDrag() {
  return createValueStore<ConnectDrag | null>(null);
}

/** The connection state a Connect hands its parts. */
export type ConnectContextValue = {
  instructionsId: string;
  connections: ValueStore<ConnectionIndex>;
  directory: ValueStore<PortDirectory>;
  selectedPort: ValueStore<ConnectPort | null>;
  drag: ValueStore<ConnectDrag | null>;
  element: ValueStore<HTMLElement | null>;
  /** Port registry; read back in document order through `directory`. */
  portCollection: Collection<ConnectPort>;
  /** Card registry used for Up, Down, Home, and End card navigation. */
  cards: Collection;
  selectOutput: (value: string) => void;
  connect: (from: string, to: string) => void;
  disconnect: (to: string) => void;
  cancel: () => void;
};

export type ConnectCardContextValue = {
  value: string;
  label: string;
  disabled: boolean;
};

export type ConnectInputContextValue = {
  value: string;
  label: string;
  kind: string;
  disabled: boolean;
  /** The input's native source selector, focused after disconnecting. */
  focusSelect: () => void;
  setTrigger: (element: HTMLElement | null) => void;
  setSelect: (element: HTMLElement | null) => void;
};

export const [ConnectContext, useConnectContext] =
  createRequiredContext<ConnectContextValue>("Connect");
export const [ConnectCardContext, useConnectCardContext] =
  createRequiredContext<ConnectCardContextValue>("ConnectCard");
export const [ConnectInputContext, useConnectInputContext] =
  createRequiredContext<ConnectInputContextValue>("ConnectInput");

export function connectPortKey(direction: ConnectPort["direction"], value: string) {
  return `${direction}:${value}`;
}

export function useConnectPort(
  port: Omit<ConnectPort, "key" | "textValue" | "element" | "anchor">,
  element: HTMLElement | null,
  anchor: HTMLElement | null,
) {
  const warn = useWarnOnce();
  const { portCollection } = useConnectContext("Connect port");
  const { value, label, kind, card, cardLabel, direction, disabled } = port;
  useLayoutEffect(() => {
    if (!element) return;
    if (!value || !kind || !label || !card || !cardLabel) {
      warn(
        `Connect:port:${direction}:${value}:${label}`,
        `Connect ${direction} "${value}" requires a nonempty value, label, kind, and labelled card. It was skipped.`,
      );
      return;
    }
    const key = connectPortKey(direction, value);
    if (
      portCollection.get(key)?.element !== undefined &&
      portCollection.get(key)?.element !== element
    ) {
      throw new Error(`Connect has duplicate ${direction} value "${value}".`);
    }
    portCollection.register({
      key,
      textValue: label,
      value,
      label,
      kind,
      card,
      cardLabel,
      direction,
      disabled,
      element,
      anchor: anchor ?? element,
    });
    return () => {
      portCollection.unregister(key, element);
    };
  }, [
    portCollection,
    value,
    label,
    kind,
    card,
    cardLabel,
    direction,
    disabled,
    element,
    anchor,
    warn,
  ]);
}

export function compatiblePorts(output: ConnectPort, input: ConnectPort) {
  return (
    output.direction === "output" &&
    input.direction === "input" &&
    output.card !== input.card &&
    output.kind === input.kind &&
    !output.disabled &&
    !input.disabled
  );
}

export function portLabel(port: ConnectPort) {
  return `${port.cardLabel}: ${port.label} (${port.kind})`;
}
