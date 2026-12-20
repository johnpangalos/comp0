import { useSelected } from "../internal/selection.js";
import { type ComponentProps } from "react";
import { useWarnOnce } from "../internal/dev.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { reviewItemProps } from "../internal/review-item.js";
import {
  describeAnnotation,
  isValidAnnotation,
  rangeStyle,
  useVideoReviewContext,
  type VideoReviewAnnotation,
} from "./video-review-shared.js";

export type VideoReviewMarkerProps = Omit<ComponentProps<"button">, "value"> &
  AsProp & {
    /** Identifier of the annotation. */
    value: string;
    annotation: VideoReviewAnnotation;
  };

/** A saved comment: selecting it pauses and seeks to its frame or segment start. */
export function VideoReviewMarker({
  as,
  value,
  annotation,
  type,
  disabled,
  style,
  onClick,
  onKeyDown,
  ...props
}: VideoReviewMarkerProps) {
  const review = useVideoReviewContext("VideoReviewMarker");
  const selected = useSelected(review.selection, value);
  const warn = useWarnOnce();
  if (!isValidAnnotation(annotation)) {
    warn(
      `video-review:${value}`,
      "VideoReviewMarker requires finite, nonnegative times and an ordered segment.",
    );
    return null;
  }

  const Part = partElement(as, "button");
  return (
    <Part
      data-comp0="video-review-marker"
      aria-description={describeAnnotation(annotation)}
      {...props}
      data-kind={annotation.kind}
      style={{ ...rangeStyle(annotation, review.duration), ...style }}
      {...reviewItemProps<HTMLButtonElement>({
        as,
        value,
        type,
        disabled: disabled || review.duration === 0,
        onClick,
        onKeyDown,
        selected,
        select: (next) => review.select(next, annotation),
      })}
    />
  );
}
