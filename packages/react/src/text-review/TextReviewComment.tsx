import { useSelected } from "../internal/selection.js";
import { type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { reviewItemProps } from "../internal/review-item.js";
import { useTextReviewContext } from "./text-review-shared.js";

export type TextReviewCommentProps = Omit<ComponentProps<"button">, "value"> &
  AsProp & {
    /** Value of the annotation whose passage this button reveals. */
    value: string;
  };

export function TextReviewComment({
  as,
  value,
  type,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: TextReviewCommentProps) {
  const review = useTextReviewContext("TextReviewComment");
  const selected = useSelected(review.selection, value);
  const Part = partElement(as, "button");
  return (
    <Part
      {...props}
      data-comp0="text-review-comment"
      {...reviewItemProps<HTMLButtonElement>({
        as,
        value,
        type,
        disabled,
        onClick,
        onKeyDown,
        selected,
        select: review.select,
      })}
    />
  );
}
