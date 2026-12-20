import { type Selection } from "../internal/selection.js";
import { type CSSProperties, type RefCallback } from "react";
import { createRequiredContext } from "../internal/context.js";

export type VideoReviewAnnotation =
  | { kind: "frame"; time: number }
  | { kind: "segment"; start: number; end: number };

export type VideoReviewEdge = "frame" | "start" | "end";

type VideoReviewContextValue = {
  duration: number;
  selection: Selection;
  draft: VideoReviewAnnotation;
  setMedia: RefCallback<HTMLVideoElement>;
  seek: (time: number) => void;
  capture: (edge: VideoReviewEdge) => void;
  select: (value: string, annotation: VideoReviewAnnotation) => void;
};

export const [VideoReviewTime, useVideoReviewTime] = createRequiredContext<number>("VideoReview");

export const [VideoReviewContext, useVideoReviewContext] =
  createRequiredContext<VideoReviewContextValue>("VideoReview");

function isTime(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function clipTime(time: number, duration: number) {
  if (!isTime(time)) return 0;
  return Math.min(time, duration);
}

export function isValidAnnotation(annotation: VideoReviewAnnotation) {
  if (annotation.kind === "frame") return isTime(annotation.time);
  return isTime(annotation.start) && isTime(annotation.end) && annotation.end >= annotation.start;
}

export function annotationRange(annotation: VideoReviewAnnotation) {
  if (annotation.kind === "frame") return { start: annotation.time, end: annotation.time };
  return annotation;
}

export function captureAnnotation(
  previous: VideoReviewAnnotation,
  edge: VideoReviewEdge,
  time: number,
): VideoReviewAnnotation {
  if (edge === "frame") return { kind: "frame", time };
  const { start, end } = annotationRange(previous);
  if (edge === "start") return { kind: "segment", start: time, end: Math.max(time, end) };
  return { kind: "segment", start: Math.min(start, time), end: time };
}

/** The range as percentages of the duration, for the consumer to position with CSS. */
export function rangeStyle(annotation: VideoReviewAnnotation, duration: number): CSSProperties {
  const { start, end } = annotationRange(annotation);
  const position = (time: number) =>
    duration > 0 ? (clipTime(time, duration) / duration) * 100 : 0;
  return {
    "--comp0-video-review-start": `${position(start)}%`,
    "--comp0-video-review-end": `${position(end)}%`,
  } as CSSProperties;
}

export function formatTime(time: number) {
  const hundredths = Math.round(time * 100);
  const minutes = Math.floor(hundredths / 6000);
  const seconds = ((hundredths % 6000) / 100).toFixed(2).padStart(5, "0");
  return `${minutes}:${seconds}`;
}

export function describeAnnotation(annotation: VideoReviewAnnotation) {
  if (annotation.kind === "frame") return `Frame at ${formatTime(annotation.time)}`;
  return `Segment from ${formatTime(annotation.start)} to ${formatTime(annotation.end)}`;
}
