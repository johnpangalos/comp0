import { useSelectionState } from "../internal/selection.js";
import { type ReactNode } from "react";
import { useCollection } from "@comp0/core";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { AccordionContext } from "./accordion-shared.js";

type AccordionValue = string | string[];

type SingleAccordionProps<T extends string> = {
  type?: "single" | undefined;
  value?: T | "" | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  /** Receives the next expanded item value rather than a DOM ChangeEvent. */
  onChange?: ((value: T | "") => void) | undefined;
  collapsible?: boolean | undefined;
  children?: ReactNode | undefined;
};

type MultipleAccordionProps<T extends string> = {
  type: "multiple";
  value?: T[] | undefined;
  defaultValue?: NoInfer<T>[] | undefined;
  onChange?: ((value: T[]) => void) | undefined;
  collapsible?: never;
  children?: ReactNode | undefined;
};

function valueToSet(value: string | string[]) {
  if (Array.isArray(value)) return new Set(value);
  if (value) return new Set([value]);
  return new Set<string>();
}

export type AccordionProps<T extends string = string> = RootProps<
  SingleAccordionProps<T> | MultipleAccordionProps<T>
>;

export function Accordion<T extends string = string>({
  as,
  children,
  type = "single",
  value,
  defaultValue,
  onChange,
  collapsible: collapsibleProp,
  ...props
}: AccordionProps<T>) {
  const collection = useCollection();
  let collapsible = collapsibleProp;
  if (collapsible === undefined) collapsible = type === "multiple";
  let initialValue: AccordionValue = "";
  if (type === "multiple") initialValue = [];
  if (defaultValue !== undefined) initialValue = defaultValue;
  const { selection, change: setCurrentValue } = useSelectionState({
    value,
    defaultValue: initialValue,
    onChange: onChange as ((value: AccordionValue) => void) | undefined,
  });

  const context = {
    type,
    selection,
    collapsible,
    collection,
    setItemOpen(key: string, open: boolean) {
      if (type === "multiple") {
        setCurrentValue((current) => {
          const nextKeys = valueToSet(current);
          if (open) nextKeys.add(key);
          else nextKeys.delete(key);
          return [...nextKeys];
        });
        return;
      }

      if (open) {
        setCurrentValue(key);
        return;
      }

      if (collapsible) setCurrentValue("");
    },
  };

  const Root = rootElement(as);
  return (
    <AccordionContext value={context}>
      <Root data-comp0="accordion" {...props} data-orientation="vertical">
        {children}
      </Root>
    </AccordionContext>
  );
}
