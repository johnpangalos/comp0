import { type ChangeEvent, type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { formatTime, useVideoReviewTime, useVideoReviewContext } from "./video-review-shared.js";

export type VideoReviewScrubberProps = Omit<
  ComponentProps<"input">,
  "type" | "min" | "max" | "value" | "defaultValue"
> &
  AsProp;

export function VideoReviewScrubber({
  as,
  step = "any",
  disabled,
  onChange,
  ...props
}: VideoReviewScrubberProps) {
  const time = useVideoReviewTime("VideoReviewScrubber");
  const { duration, seek } = useVideoReviewContext("VideoReviewScrubber");
  const Part = partElement(as, "input");
  return (
    <Part
      data-comp0="video-review-scrubber"
      aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
      {...props}
      type="range"
      min={0}
      max={duration}
      step={step}
      value={time}
      disabled={disabled || duration === 0}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        onChange?.(event);
        if (!event.defaultPrevented) seek(event.currentTarget.valueAsNumber);
      }}
    />
  );
}
