import { useSelected } from "../internal/selection.js";
import { type ComponentProps } from "react";
import { useWarnOnce } from "../internal/dev.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { reviewItemProps } from "../internal/review-item.js";
import {
  type ImageReviewAnnotation,
  annotationStyle,
  isValidAnnotation,
} from "./image-review-model.js";
import { useImageReviewContext } from "./image-review-shared.js";

export type ImageReviewMarkerProps = Omit<ComponentProps<"button">, "value"> &
  AsProp & {
    /** Identifier shared with the corresponding comment button. */
    value: string;
    annotation: ImageReviewAnnotation;
  };

export function ImageReviewMarker({
  as,
  value,
  annotation,
  type,
  disabled,
  style,
  onClick,
  onKeyDown,
  ...props
}: ImageReviewMarkerProps) {
  const review = useImageReviewContext("ImageReviewMarker");
  const selected = useSelected(review.selection, value);
  const warn = useWarnOnce();
  if (!isValidAnnotation(annotation)) {
    warn(
      `image-review:${value}`,
      "ImageReviewMarker requires coordinates inside the image and a positive region size.",
    );
    return null;
  }

  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="image-review-marker"
      {...props}
      data-kind={annotation.kind}
      style={{
        ...style,
        ...annotationStyle(annotation),
        pointerEvents: review.mode && review.onCreate ? "none" : style?.pointerEvents,
      }}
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
