import { useState, useRef, type ComponentProps } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useStoreSelector } from "../internal/value-store.js";
import {
  ConnectInputContext,
  useConnectCardContext,
  useConnectContext,
  useConnectPort,
} from "./connect-shared.js";

export type ConnectInputProps = ComponentProps<"div"> &
  AsProp & {
    value: string;
    label: string;
    kind: string;
    disabled?: boolean;
  };

export function ConnectInput({
  as,
  value,
  label,
  kind,
  disabled: disabledProp = false,
  children,
  ref,
  ...props
}: ConnectInputProps) {
  const context = useConnectContext("ConnectInput");
  const card = useConnectCardContext("ConnectInput");
  const disabled = disabledProp || card.disabled;
  const selectRef = useRef<HTMLElement | null>(null);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  useConnectPort(
    {
      value,
      label,
      kind,
      card: card.value,
      cardLabel: card.label,
      direction: "input",
      disabled,
    },
    element,
    anchor,
  );
  const connected = useStoreSelector(context.connections, (state) => state.byInput.has(value));
  const inputRef = useComposedRefs(ref, setElement);
  const inputContext = {
    value,
    label,
    kind,
    disabled,
    focusSelect() {
      selectRef.current?.focus();
    },
    setTrigger: setAnchor,
    setSelect(element: HTMLElement | null) {
      selectRef.current = element;
    },
  };
  const Part = partElement(as, "div");
  return (
    <ConnectInputContext value={inputContext}>
      <Part
        data-comp0="connect-input"
        {...props}
        ref={inputRef}
        data-connected={dataAttr(connected)}
      >
        {children}
      </Part>
    </ConnectInputContext>
  );
}
