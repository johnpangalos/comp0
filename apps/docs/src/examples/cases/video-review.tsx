import { Portraits } from "../portraits.js";
import { useId, useRef, useState, type CSSProperties } from "react";
import { PauseIcon, PlayIcon, XMarkIcon } from "@heroicons/react/16/solid";
import {
  Button,
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
  RangeSlider,
  RangeSliderThumb,
  VideoReview,
  VideoReviewCapture,
  VideoReviewMarker,
  VideoReviewMedia,
  VideoReviewPreview,
  VideoReviewScrubber,
  type VideoReviewAnnotation,
} from "@comp0/react";

type Comment = { id: string; author: string; text: string; annotation: VideoReviewAnnotation };

const duration = 12;
const initialComments: readonly Comment[] = [
  {
    id: "birds",
    author: "Maya",
    text: "The gulls are lovely. Can we hold on them a beat longer?",
    annotation: { kind: "frame", time: 2 },
  },
  {
    id: "sunset",
    author: "Jon",
    text: "This is the shot. Slow the sunset down.",
    annotation: { kind: "segment", start: 4.5, end: 6.5 },
  },
  {
    id: "lamp",
    author: "Priya",
    text: "Bring the lamp on a little earlier.",
    annotation: { kind: "frame", time: 9 },
  },
];

function startOf(annotation: VideoReviewAnnotation) {
  return annotation.kind === "frame" ? annotation.time : annotation.start;
}

function spanOf(annotation: VideoReviewAnnotation): [number, number] {
  if (annotation.kind === "frame") return [annotation.time, annotation.time];
  return [annotation.start, annotation.end];
}

function formatTime(seconds: number) {
  return `0:${seconds.toFixed(0).padStart(2, "0")}`;
}

/** Slides the bubble along the timeline so it stays inside it, and its tail meets the portrait. */
function bubbleStyle(annotation: VideoReviewAnnotation) {
  const at = `${(startOf(annotation) / duration) * 100}%`;
  return { "--at": at } as CSSProperties;
}

type CommentPinProps = {
  comment: Comment;
  authors: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** A portrait or span on the timeline and the bubble it opens. */
function CommentPin({ comment, authors, open, onOpenChange }: CommentPinProps) {
  const pin = useRef<HTMLButtonElement>(null);

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <VideoReviewMarker
        as={PopoverTrigger}
        ref={pin}
        value={comment.id}
        annotation={comment.annotation}
        aria-label={comment.text}
        className="group absolute inset-y-0 left-(--comp0-video-review-start) flex items-center rounded-full hover:z-10 focus-visible:z-10 data-selected:z-10 outline-offset-2 outline-teal-600 focus-visible:outline-2 data-[kind=frame]:w-7 data-[kind=frame]:-translate-x-1/2 data-[kind=segment]:right-[calc(100%-var(--comp0-video-review-end))] data-[kind=segment]:min-w-6"
      >
        <span className="absolute inset-x-0 hidden h-3 rounded-full bg-teal-600 group-data-[kind=segment]:block dark:bg-teal-400" />
        <span className="relative inline-flex rounded-full shadow-sm motion-safe:transition-transform group-hover:scale-110 group-data-[kind=segment]:-translate-x-1/2 group-data-selected:ring-4 group-data-selected:ring-teal-500">
          <Portraits names={authors} size={28} />
        </span>
      </VideoReviewMarker>
      <PopoverContent
        popover="none"
        aria-label={`Comment by ${comment.author}`}
        style={bubbleStyle(comment.annotation)}
        className="absolute bottom-full left-(--at) z-10 mb-2 w-60 max-w-[calc(100vw-3rem)] -translate-x-(--at) rounded-2xl bg-white p-3 pr-9 text-sm shadow-xl ring-1 shadow-zinc-950/20 ring-zinc-950/10 outline-none dark:bg-zinc-800 dark:ring-white/15"
      >
        <p className="mb-2 flex items-center gap-2 font-semibold text-zinc-950 dark:text-white">
          <Portraits names={[comment.author]} />
          {comment.author}
        </p>
        <p className="wrap-anywhere text-zinc-800 dark:text-zinc-200">{comment.text}</p>
        <Button
          aria-label="Close comment"
          onClick={() => {
            pin.current?.focus();
            onOpenChange(false);
          }}
          className="absolute top-2 right-2 grid size-7 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-zinc-400 dark:hover:bg-white/10"
        >
          <XMarkIcon className="size-4" />
        </Button>
        <PopoverArrow className="absolute -bottom-1.5 left-(--at) size-3 -translate-x-1/2 rotate-45 rounded-br-xs border-r border-b border-zinc-950/10 bg-white dark:border-white/15 dark:bg-zinc-800" />
      </PopoverContent>
    </Popover>
  );
}

export function Example() {
  const descriptionId = useId();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState("");
  const [draft, setDraft] = useState<VideoReviewAnnotation>({ kind: "segment", start: 7, end: 10 });
  const [comments, setComments] = useState(initialComments);
  const [start, end] = spanOf(draft);
  let position = `Frame at ${start.toFixed(2)} s`;
  if (end > start) position = `Span from ${start.toFixed(2)} to ${end.toFixed(2)} s`;

  function togglePlay() {
    if (!video.current?.paused) return video.current?.pause();
    setSelected("");
    void video.current.play();
  }

  /** Drags one end of the span, and shows the frame it lands on. */
  function changeSpan([nextStart, nextEnd]: [number, number]) {
    let edge = nextEnd;
    if (nextStart !== start) edge = nextStart;
    if (nextStart === nextEnd) setDraft({ kind: "frame", time: edge });
    else setDraft({ kind: "segment", start: nextStart, end: nextEnd });
    if (!video.current) return;
    video.current.pause();
    video.current.currentTime = edge;
  }

  return (
    <VideoReview
      as="section"
      aria-label="Harbour film review"
      className="grid w-full max-w-2xl grid-cols-1 gap-3"
      value={selected}
      onChange={setSelected}
      draft={draft}
      onCreate={setDraft}
    >
      <VideoReviewMedia
        ref={video}
        src="/media/video-review-demo.webm"
        poster="/video-review-demo.webp"
        preload="metadata"
        controls={false}
        muted
        playsInline
        aria-describedby={descriptionId}
        onClick={togglePlay}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="aspect-video w-full rounded-xl bg-zinc-950"
      />
      <p id={descriptionId} className="sr-only">
        Silent animation: a sailboat crosses a bay as the sun sets and a lighthouse comes on.
      </p>
      <div className="flex items-end gap-3">
        <Button
          aria-label={playing ? "Pause" : "Play"}
          onClick={togglePlay}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-950 text-white outline-offset-2 outline-teal-600 focus-visible:outline-2 dark:bg-white dark:text-zinc-950"
        >
          {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />}
        </Button>
        <div className="min-w-0 flex-1">
          <div className="relative mx-4 mb-2 h-8">
            {comments.map((comment) => (
              <CommentPin
                key={comment.id}
                comment={comment}
                authors={comments
                  .filter((other) => startOf(other.annotation) === startOf(comment.annotation))
                  .map((other) => other.author)}
                open={comment.id === selected}
                onOpenChange={(open) => setSelected(open ? comment.id : "")}
              />
            ))}
          </div>
          <div className="relative mx-4 h-12 rounded-md bg-[url(/video-review-strip.webp)] bg-size-[100%_100%]">
            <VideoReviewPreview className="absolute inset-y-0 left-(--comp0-video-review-start) right-[calc(100%-var(--comp0-video-review-end))] border-y-3 border-teal-600 bg-white/25" />
            <VideoReviewScrubber
              aria-label="Video position"
              step={0.25}
              className="absolute inset-y-0 -inset-x-0.5 w-[calc(100%+0.25rem)] cursor-pointer appearance-none rounded-md bg-transparent outline-offset-2 outline-teal-600 focus-visible:outline-2 [&::-moz-range-thumb]:h-12 [&::-moz-range-thumb]:w-1 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:ring-1 [&::-moz-range-thumb]:ring-zinc-950/60 [&::-webkit-slider-thumb]:h-12 [&::-webkit-slider-thumb]:w-1 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:ring-1 [&::-webkit-slider-thumb]:ring-zinc-950/60"
            />
            <RangeSlider
              aria-label="Comment span"
              min={0}
              max={duration}
              step={0.25}
              value={[start, end]}
              onChange={changeSpan}
              className="pointer-events-none absolute inset-0"
            >
              <RangeSliderThumb
                thumb="start"
                aria-label="Comment start"
                aria-valuetext={`${start.toFixed(2)} seconds`}
                style={{ left: "calc(var(--comp0-range-slider-start) * 100%)" }}
                className="group pointer-events-auto absolute inset-y-0 w-6 -translate-x-full cursor-ew-resize outline-none"
              >
                <span className="ml-auto grid h-full w-3.5 place-items-center rounded-l-lg bg-teal-600 outline-offset-2 outline-teal-600 group-focus-visible:outline-2 group-data-dragging:bg-teal-700">
                  <span className="h-5 w-0.5 rounded-full bg-white" />
                </span>
              </RangeSliderThumb>
              <RangeSliderThumb
                thumb="end"
                aria-label="Comment end"
                aria-valuetext={`${end.toFixed(2)} seconds`}
                style={{ left: "calc(var(--comp0-range-slider-end) * 100%)" }}
                className="group pointer-events-auto absolute inset-y-0 w-6 cursor-ew-resize outline-none"
              >
                <span className="grid h-full w-3.5 place-items-center rounded-r-lg bg-teal-600 outline-offset-2 outline-teal-600 group-focus-visible:outline-2 group-data-dragging:bg-teal-700">
                  <span className="h-5 w-0.5 rounded-full bg-white" />
                </span>
              </RangeSliderThumb>
            </RangeSlider>
          </div>
        </div>
      </div>
      <ul aria-label="Comments" className="flex flex-wrap gap-2">
        {comments.map((comment) => (
          <li key={comment.id}>
            <VideoReviewMarker
              value={comment.id}
              annotation={comment.annotation}
              className="flex items-center gap-2 rounded-full border border-zinc-950/10 px-3 py-1.5 text-sm text-zinc-600 outline-teal-600 hover:bg-zinc-100 focus-visible:outline-2 data-selected:border-teal-700 data-selected:bg-teal-50 dark:border-white/15 dark:text-zinc-400 dark:hover:bg-white/5 dark:data-selected:border-teal-400 dark:data-selected:bg-teal-950"
            >
              <Portraits names={[comment.author]} size={22} />
              <b className="font-medium text-zinc-950 dark:text-white">{comment.author}</b>
              {formatTime(startOf(comment.annotation))}
            </VideoReviewMarker>
          </li>
        ))}
      </ul>
      <form
        className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-950/10 p-3 dark:border-white/15"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const text = new FormData(form).get("comment");
          if (typeof text !== "string" || !text.trim()) return;
          const id = `comment-${comments.length}`;
          setComments((all) => [
            ...all,
            { id, author: "You", text: text.trim(), annotation: draft },
          ]);
          form.reset();
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Portraits names={["You"]} size={28} />
          <input
            name="comment"
            required
            autoComplete="off"
            aria-label="Comment"
            placeholder="Leave a comment"
            className="min-h-10 min-w-0 flex-[1_1_8rem] bg-transparent px-1 text-base text-zinc-950 outline-offset-4 outline-teal-600 placeholder:text-zinc-500 focus-visible:outline-2 sm:text-sm dark:text-white dark:placeholder:text-zinc-400"
          />
          <Button
            type="submit"
            className="rounded-full bg-teal-700 px-3 py-1.5 text-sm font-medium text-white outline-offset-2 outline-teal-600 hover:bg-teal-800 focus-visible:outline-2 dark:bg-teal-400 dark:text-zinc-950 dark:hover:bg-teal-300"
          >
            Add comment
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-x-1 gap-y-2 text-sm">
          <output className="basis-full px-1 text-zinc-600 tabular-nums sm:mr-auto sm:basis-auto dark:text-zinc-400">
            {position}
          </output>
          <VideoReviewCapture
            edge="frame"
            className="rounded-full px-2.5 py-1 text-zinc-700 outline-teal-600 hover:bg-zinc-100 focus-visible:outline-2 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-white/10"
          >
            This frame
          </VideoReviewCapture>
          <VideoReviewCapture
            edge="start"
            className="rounded-full px-2.5 py-1 text-zinc-700 outline-teal-600 hover:bg-zinc-100 focus-visible:outline-2 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-white/10"
          >
            Set start
          </VideoReviewCapture>
          <VideoReviewCapture
            edge="end"
            className="rounded-full px-2.5 py-1 text-zinc-700 outline-teal-600 hover:bg-zinc-100 focus-visible:outline-2 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-white/10"
          >
            Set end
          </VideoReviewCapture>
        </div>
      </form>
    </VideoReview>
  );
}
