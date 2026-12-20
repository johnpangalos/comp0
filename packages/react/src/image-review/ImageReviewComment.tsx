import { useSelected } from "../internal/selection.js";
import { type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { reviewItemProps } from "../internal/review-item.js";
import { useImageReviewContext } from "./image-review-shared.js";

export type ImageReviewCommentProps = Omit<ComponentProps<"button">, "value"> &
  AsProp & {
    /** Identifier shared with the annotation marker. */
    value: string;
  };

export function ImageReviewComment({
  as,
  value,
  type,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: ImageReviewCommentProps) {
  const review = useImageReviewContext("ImageReviewComment");
  const selected = useSelected(review.selection, value);
  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="image-review-comment"
      {...props}
      {...reviewItemProps<HTMLButtonElement>({
        as,
        value,
        type,
        disabled,
        onClick,
        onKeyDown,
        selected,
        select: review.setValue,
      })}
    />
  );
}
