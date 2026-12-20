import { type ComponentProps, type KeyboardEvent, type MouseEvent } from "react";
import { dataAttr } from "@comp0/core";
import { disabledProps } from "./disabled.js";

export type ReviewItemOptions<TElement extends HTMLElement> = {
  /** Value of the item this part represents. */
  value: string;
  selected: boolean;
  select: (value: string) => void;
  disabled?: boolean | undefined;
  /** The part's `as` prop: anything but a plain button is not natively disableable. */
  as: unknown;
  type?: ComponentProps<"button">["type"];
  onClick?: ((event: MouseEvent<TElement>) => void) | undefined;
  onKeyDown?: ((event: KeyboardEvent<TElement>) => void) | undefined;
};

/**
 * Props for a review part (marker, comment, annotation) that selects the item it
 * identifies on click: the pressed and selected state, its `data-value`, a button
 * `type`, and `disabledProps`. Spread after the consumer's props, and destructure
 * `onClick`/`onKeyDown`/`disabled`/`type` out of those first.
 */
export function reviewItemProps<TElement extends HTMLElement>({
  value,
  selected,
  select,
  disabled,
  as,
  type,
  onClick,
  onKeyDown,
}: ReviewItemOptions<TElement>) {
  const native = as === undefined || as === "button";
  return {
    type: native ? (type ?? "button") : undefined,
    "aria-pressed": selected,
    "data-selected": dataAttr(selected),
    "data-value": value,
    ...disabledProps<TElement>(disabled, {
      native,
      onKeyDown,
      onClick(event) {
        onClick?.(event);
        if (!event.defaultPrevented) select(value);
      },
    }),
  };
}
