import { type ComponentProps, type ComponentPropsWithRef, type ElementType } from "react";
import { type Button, type ButtonOwnProps } from "../button/Button.js";

/**
 * The props an `as` element takes beyond a button's own. Button is generic, so
 * TypeScript cannot read its props from its type; it is named here instead.
 * Another generic component accepts any extra prop.
 */
type ElementExtraProps<TElement extends ElementType> = [TElement, typeof Button] extends [
  typeof Button,
  TElement,
]
  ? ButtonOwnProps
  : ComponentPropsWithRef<TElement>;

/**
 * Props for a part that is a button: a button's props plus, when `as` names an
 * element or component, the extra props that one takes, such as `pending` for
 * `as={Button}` or `href` for `as="a"`.
 */
export type ButtonPartProps<TElement extends ElementType = "button"> = ComponentProps<"button"> &
  Omit<ElementExtraProps<TElement>, keyof ComponentProps<"button"> | "as"> & {
    as?: TElement | undefined;
  };
