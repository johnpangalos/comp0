import { useSelectionState } from "../internal/selection.js";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { useControllableState } from "@comp0/core";
import { useWarnOnce } from "../internal/dev.js";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import {
  captureAnnotation,
  clipTime,
  isValidAnnotation,
  VideoReviewContext,
  VideoReviewTime,
  type VideoReviewAnnotation,
  type VideoReviewEdge,
} from "./video-review-shared.js";

const emptyMedia = { duration: 0, time: 0 };
const mediaEvents = [
  "loadedmetadata",
  "durationchange",
  "emptied",
  "timeupdate",
  "seeking",
  "seeked",
] as const;
const firstFrame: VideoReviewAnnotation = { kind: "frame", time: 0 };

export type VideoReviewProps<T extends string = string> = RootProps<{
  children?: ReactNode | undefined;
  /** Selected or initially selected annotation value, or "" for none. */
  value?: T | "" | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  onChange?: ((value: T | "") => void) | undefined;
  /** Captured frame or segment, for a host that also edits it with its own control. */
  draft?: VideoReviewAnnotation | undefined;
  /** Reports the captured frame or segment so the host can collect a comment and save it. */
  onCreate?: ((annotation: VideoReviewAnnotation) => void) | undefined;
}>;

export function VideoReview<T extends string = string>({
  as,
  children,
  value,
  defaultValue = "",
  onChange,
  draft: draftProp,
  onCreate,
  ...props
}: VideoReviewProps<T>) {
  const media = useRef<HTMLVideoElement | null>(null);
  // WebKit keeps reporting the previous currentTime until a seek finishes, so the
  // requested position stands in for it until the matching seeked event.
  const pendingSeek = useRef<number | null>(null);
  const [{ duration, time }, setTiming] = useState(emptyMedia);
  const warn = useWarnOnce();
  const [storedDraft, setDraft] = useControllableState<VideoReviewAnnotation>({
    value: draftProp,
    defaultValue: firstFrame,
  });
  let draft = storedDraft;
  if (!isValidAnnotation(draft)) {
    warn(
      "video-review-draft",
      "VideoReview requires a draft with finite, nonnegative times and an ordered segment.",
    );
    draft = firstFrame;
  }
  const { selection, change: setSelected } = useSelectionState<string>({
    value,
    defaultValue,
    onChange: onChange as ((value: string) => void) | undefined,
  });

  // The media element connects through a ref callback. Its identity stays stable so
  // updating playback state does not disconnect and reconnect the listeners.
  const setMedia = useCallback((element: HTMLVideoElement | null) => {
    media.current = element;
    if (!element) return;
    const sync = (event?: Event) => {
      const length =
        Number.isFinite(element.duration) && element.duration > 0 ? element.duration : 0;
      // A settled seek, whoever requested it, makes currentTime authoritative again.
      if (event?.type === "emptied" || (event?.type === "seeked" && !element.seeking)) {
        pendingSeek.current = null;
      }
      const current = clipTime(pendingSeek.current ?? element.currentTime, length);
      setTiming((previous) =>
        previous.duration === length && previous.time === current
          ? previous
          : { duration: length, time: current },
      );
    };
    sync();
    for (const event of mediaEvents) element.addEventListener(event, sync);
    return () => {
      for (const event of mediaEvents) element.removeEventListener(event, sync);
      if (media.current === element) {
        media.current = null;
        pendingSeek.current = null;
        setTiming(emptyMedia);
      }
    };
  }, []);

  function seek(next: number) {
    const video = media.current;
    if (!video || duration === 0) return;
    const target = clipTime(next, duration);
    pendingSeek.current = video.currentTime === target && !video.seeking ? null : target;
    video.currentTime = target;
    setTiming({ duration, time: target });
  }

  function capture(edge: VideoReviewEdge) {
    const video = media.current;
    if (!video || duration === 0) return;
    video.pause();
    const next = captureAnnotation(
      draft,
      edge,
      clipTime(pendingSeek.current ?? video.currentTime, duration),
    );
    setDraft(next);
    onCreate?.(next);
  }

  function select(next: string, annotation: VideoReviewAnnotation) {
    const video = media.current;
    if (!video || duration === 0) return;
    video.pause();
    seek(annotation.kind === "frame" ? annotation.time : annotation.start);
    setSelected(next);
  }

  const Root = rootElement(as);
  return (
    <VideoReviewTime value={time}>
      <VideoReviewContext value={{ duration, selection, draft, setMedia, seek, capture, select }}>
        <Root data-comp0="video-review" {...props}>
          {children}
        </Root>
      </VideoReviewContext>
    </VideoReviewTime>
  );
}
