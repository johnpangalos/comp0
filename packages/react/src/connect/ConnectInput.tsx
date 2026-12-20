import { useState, type ComponentProps } from "react";
import { composeRefs, dataAttr } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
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
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [select, setSelect] = useState<HTMLElement | null>(null);
  useConnectPort(
    { value, label, kind, card: card.value, cardLabel: card.label, direction: "input", disabled },
    element,
    trigger,
  );
  const Part = partElement(as, "div");
  return (
    <ConnectInputContext value={{ value, label, kind, disabled, select, setTrigger, setSelect }}>
      <Part
        data-comp0="connect-input"
        {...props}
        ref={composeRefs(ref, setElement)}
        data-connected={dataAttr(context.byInput.has(value))}
      >
        {children}
      </Part>
    </ConnectInputContext>
  );
}
