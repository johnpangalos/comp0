import { Portraits } from "../portraits.js";
import { useId, useRef, useState, type CSSProperties } from "react";
import { ChatBubbleOvalLeftIcon, XMarkIcon } from "@heroicons/react/16/solid";
import {
  Button,
  ImageReview,
  ImageReviewComment,
  ImageReviewMarker,
  ImageReviewPreview,
  ImageReviewSurface,
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
  ToggleButton,
  type ImageReviewAnnotation,
} from "@comp0/react";

type Message = { author: string; time: string; text: string };
type Thread = { id: string; annotation: ImageReviewAnnotation; messages: Message[] };

const initialThreads: Thread[] = [
  {
    id: "headline",
    annotation: { kind: "point", x: 0.594, y: 0.29 },
    messages: [
      {
        author: "Maya",
        time: "2h ago",
        text: "Love this line. Could it sit a little higher so the sun gets more room?",
      },
      { author: "Jon", time: "1h ago", text: "Agreed, moving it up 40 px." },
    ],
  },
  {
    id: "lighthouse",
    annotation: { kind: "point", x: 0.815, y: 0.2 },
    messages: [
      {
        author: "Jon",
        time: "45m ago",
        text: "Could the lamp glow a little warmer to match the sunset?",
      },
    ],
  },
  {
    id: "button",
    annotation: { kind: "point", x: 0.284, y: 0.67 },
    messages: [
      { author: "Priya", time: "10m ago", text: "Say “Book tonight” here. It tested better." },
    ],
  },
];

/** Opens away from the nearest edge, and slides along the image so its tail meets the marker. */
function bubblePosition({ x, y }: ImageReviewAnnotation) {
  const style: Record<string, string> = { left: `${x * 100}%`, translate: `-${x * 100}%` };
  if (y > 0.5) style["bottom"] = `calc(${(1 - y) * 100}% + 1.65rem)`;
  else style["top"] = `calc(${y * 100}% + 1.65rem)`;
  return style as CSSProperties;
}

type CommentProps = {
  thread: Thread;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSend: (text: string) => void;
};

/** A thread on the image and the bubble it opens. */
function Comment({ thread, open, onOpenChange, onSend }: CommentProps) {
  const marker = useRef<HTMLButtonElement>(null);
  const { annotation, messages } = thread;
  const isNew = messages.length === 0;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <ImageReviewMarker
        as={PopoverTrigger}
        ref={marker}
        value={thread.id}
        annotation={annotation}
        aria-label={`Comment by ${messages[0]?.author ?? "you"}`}
        className="group absolute top-(--comp0-image-review-y) left-(--comp0-image-review-x) z-10 grid min-h-10 min-w-10 -translate-1/2 place-items-center rounded-full outline-none hover:z-20 focus-visible:z-30 data-selected:z-20"
      >
        <span className="inline-flex rounded-full shadow-lg motion-safe:transition-transform group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-teal-500 group-data-selected:scale-110">
          <Portraits names={isNew ? ["You"] : messages.map(({ author }) => author)} size={30} />
        </span>
      </ImageReviewMarker>
      <PopoverContent
        popover="none"
        aria-label={isNew ? "New comment" : `Comment by ${messages[0]?.author}`}
        style={bubblePosition(annotation)}
        className="absolute z-20 w-70 max-w-full rounded-2xl bg-white p-3 text-sm shadow-xl ring-1 shadow-zinc-950/20 ring-zinc-950/10 outline-none dark:bg-zinc-800 dark:ring-white/15"
      >
        <PopoverArrow
          data-above={annotation.y > 0.5 || undefined}
          style={{ left: `clamp(1rem, ${annotation.x * 100}%, 100% - 1rem)` }}
          className="absolute -top-1.5 size-3 -translate-x-1/2 rotate-45 rounded-tl-xs border-t border-l border-zinc-950/10 bg-white data-above:top-auto data-above:-bottom-1.5 data-above:rotate-225 dark:border-white/15 dark:bg-zinc-800"
        />
        <Button
          aria-label="Close comment"
          onClick={() => {
            marker.current?.focus();
            onOpenChange(false);
          }}
          className="absolute top-2 right-2 grid size-7 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-zinc-400 dark:hover:bg-white/10"
        >
          <XMarkIcon className="size-4" />
        </Button>
        {isNew && (
          <p className="leading-7 font-semibold text-zinc-950 dark:text-white">New comment</p>
        )}
        <ul className="grid gap-3">
          {messages.map((message, index) => (
            <li key={index} className="grid grid-cols-[auto_1fr] gap-x-2">
              <span className="row-span-2">
                <Portraits names={[message.author]} size={28} />
              </span>
              <p className="text-xs leading-7 text-zinc-500 dark:text-zinc-400">
                <b className="font-semibold text-zinc-950 dark:text-white">{message.author}</b>{" "}
                {message.time}
              </p>
              <p className="wrap-anywhere text-zinc-800 dark:text-zinc-200">{message.text}</p>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const text = new FormData(form).get("text");
            if (typeof text !== "string" || !text.trim()) return;
            onSend(text.trim());
            form.reset();
          }}
        >
          <input
            name="text"
            required
            autoComplete="off"
            autoFocus={isNew}
            aria-label={isNew ? "Comment" : "Reply"}
            placeholder={isNew ? "Add a comment" : "Reply"}
            className="min-w-0 flex-1 rounded-full border border-zinc-950/15 bg-transparent px-3 py-1.5 text-base text-zinc-950 outline-teal-600 placeholder:text-zinc-500 focus-visible:outline-2 sm:text-sm dark:border-white/20 dark:text-white dark:placeholder:text-zinc-400"
          />
          <Button
            type="submit"
            className="rounded-full bg-teal-700 px-3 py-1.5 font-medium text-white outline-offset-2 outline-teal-600 hover:bg-teal-800 focus-visible:outline-2 dark:bg-teal-400 dark:text-zinc-950 dark:hover:bg-teal-300"
          >
            Send
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function Example() {
  const hint = useId();
  const nextId = useRef(1);
  const addButton = useRef<HTMLButtonElement>(null);
  const [threads, setThreads] = useState(initialThreads);
  const [selected, setSelected] = useState("");
  const [adding, setAdding] = useState(false);

  function select(id: string) {
    setSelected(id);
    // Leaving a bubble without writing anything takes its marker away again.
    const kept = threads.filter((thread) => thread.id === id || thread.messages.length > 0);
    if (kept.length === threads.length) return;
    setThreads(kept);
    addButton.current?.focus();
  }

  function create(annotation: ImageReviewAnnotation) {
    const id = `comment-${nextId.current++}`;
    setThreads((all) => [...all, { id, annotation, messages: [] }]);
    setSelected(id);
    setAdding(false);
  }

  function send(id: string, text: string) {
    const message = { author: "You", time: "Just now", text };
    setThreads((all) =>
      all.map((thread) =>
        thread.id === id ? { ...thread, messages: [...thread.messages, message] } : thread,
      ),
    );
  }

  return (
    <ImageReview
      as="div"
      className="grid w-full max-w-2xl gap-3"
      value={selected}
      onChange={select}
      mode={adding ? "point" : undefined}
      onCreate={create}
    >
      <div className="flex min-h-10 items-center justify-between gap-4">
        <p id={hint} className="text-sm text-zinc-600 dark:text-zinc-400">
          {adding
            ? "Click the picture, or press the arrow keys and Enter."
            : "Select a portrait to read the thread."}
        </p>
        <ToggleButton
          ref={addButton}
          selected={adding}
          onChange={(next) => {
            select("");
            setAdding(next);
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-950/15 px-3 py-1.5 text-sm font-medium text-zinc-950 outline-teal-600 hover:bg-zinc-100 focus-visible:outline-2 data-selected:border-teal-700 data-selected:bg-teal-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10 dark:data-selected:border-teal-400 dark:data-selected:bg-teal-950"
        >
          <ChatBubbleOvalLeftIcon className="size-4" />
          Add comment
        </ToggleButton>
      </div>
      <ImageReviewSurface
        aria-label="Landing page design"
        aria-describedby={hint}
        data-adding={adding || undefined}
        className="relative rounded-xl outline-offset-2 outline-teal-600 focus-visible:outline-2 data-adding:cursor-crosshair"
      >
        <img
          src="/image-review-demo.webp"
          width={1586}
          height={992}
          alt="Landing page for Harbour Lights: a sailboat at sunset beside a lighthouse, the headline “Catch the last light at sea”, and a Book a seat button"
          draggable={false}
          onPointerDown={() => select("")}
          className="block h-auto w-full rounded-xl"
        />
        {threads.map((thread) => (
          <Comment
            key={thread.id}
            thread={thread}
            open={thread.id === selected}
            onOpenChange={(open) => select(open ? thread.id : "")}
            onSend={(text) => send(thread.id, text)}
          />
        ))}
        <ImageReviewPreview className="pointer-events-none absolute top-(--comp0-image-review-y) left-(--comp0-image-review-x) z-20 -translate-1/2 rounded-full opacity-80">
          <Portraits names={["You"]} size={30} />
        </ImageReviewPreview>
      </ImageReviewSurface>
      <ul aria-label="Comments" className="flex flex-wrap gap-2">
        {threads.map(({ id, messages }) => {
          const first = messages[0];
          if (!first) return null;
          return (
            <li key={id}>
              <ImageReviewComment
                value={id}
                className="flex items-center gap-2 rounded-full border border-zinc-950/10 px-3 py-1.5 text-sm text-zinc-600 outline-teal-600 hover:bg-zinc-100 focus-visible:outline-2 data-selected:border-teal-700 data-selected:bg-teal-50 dark:border-white/15 dark:text-zinc-400 dark:hover:bg-white/5 dark:data-selected:border-teal-400 dark:data-selected:bg-teal-950"
              >
                <Portraits names={messages.map(({ author }) => author)} size={22} />
                <b className="font-medium text-zinc-950 dark:text-white">
                  {[...new Set(messages.map(({ author }) => author))].join(", ")}
                </b>
                {first.time}
              </ImageReviewComment>
            </li>
          );
        })}
      </ul>
    </ImageReview>
  );
}
