import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
} from "react";
import { dataAttr, useComposedRefs, useControllableState } from "@comp0/core";
import { useFormReset } from "../internal/form-control-state.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { RatingContext } from "./rating-shared.js";

export type RatingProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> &
  AsProp & {
    /** Shared submission name for the item radios; generated when absent. */
    name?: string | undefined;
    value?: number | undefined;
    defaultValue?: number | undefined;
    /** Receives the next rating rather than a native ChangeEvent. */
    onChange?: ((value: number) => void) | undefined;
    disabled?: boolean | undefined;
    /** Requires one item in the group to be selected. */
    required?: boolean | undefined;
    /** Keeps the item radios focusable while preventing changes. */
    readOnly?: boolean | undefined;
  };

export function Rating({
  as,
  children,
  name,
  value,
  defaultValue = 0,
  onChange,
  disabled,
  required,
  readOnly,
  onPointerLeave,
  ref,
  ...props
}: RatingProps) {
  const generatedName = useId();
  const [selected, setSelected, selectedState] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const [highlight, setHighlight] = useState<number | null>(null);
  const resolvedDisabled = Boolean(disabled);
  const resolvedReadOnly = Boolean(readOnly);

  // The root is a div, so the first item radio anchors the form reset like RadioGroup's fieldset.
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLInputElement | null>(null);
  useLayoutEffect(() => {
    anchorRef.current = rootRef.current?.querySelector("input") ?? null;
  });
  useFormReset({
    controlRef: anchorRef,
    state: {
      ...selectedState,
      reset() {
        selectedState.reset();
        // The pointer may still rest on an item, and its preview would hide the reset value.
        setHighlight(null);
      },
    },
    readValue: () =>
      Number(rootRef.current?.querySelector<HTMLInputElement>("input:checked")?.value ?? 0),
  });
  const composedRef = useComposedRefs(ref, rootRef);

  const Part = partElement(as, "div");
  return (
    <RatingContext
      value={{
        name: name ?? generatedName,
        value: selected,
        highlight,
        disabled: resolvedDisabled,
        required: Boolean(required),
        readOnly: resolvedReadOnly,
        setValue: setSelected,
        setHighlight(next) {
          // A rating that cannot change must not preview one on hover.
          if (resolvedDisabled || resolvedReadOnly) return;
          setHighlight(next);
        },
      }}
    >
      <Part
        data-comp0="rating"
        // Radios have no read-only state of their own, so the group says it.
        aria-readonly={resolvedReadOnly || undefined}
        {...props}
        ref={composedRef}
        role={props.role ?? "radiogroup"}
        data-disabled={dataAttr(resolvedDisabled)}
        data-readonly={dataAttr(resolvedReadOnly)}
        onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
          onPointerLeave?.(event);
          if (event.defaultPrevented) return;
          setHighlight(null);
        }}
      >
        {children}
      </Part>
    </RatingContext>
  );
}
