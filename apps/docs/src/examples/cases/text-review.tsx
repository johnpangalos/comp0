import { Portraits } from "../portraits.js";
import { useEffect, useId, useRef, useState } from "react";
import {
  Button,
  Label,
  TextReview,
  TextReviewAdd,
  TextReviewComment,
  TextReviewPassage,
  TextReviewSelection,
  type TextReviewAnnotation,
} from "@comp0/react";

type Message = { author: string; text: string };
type Note = TextReviewAnnotation & { messages: readonly Message[] };

const passage =
  "We sailed from the harbour at six, just as the wind turned west. By the time the lighthouse came on, the whole bay was the colour of copper, and nobody wanted to be the first to say we should head home.";

function note(value: string, exact: string, messages: readonly Message[]): Note {
  const start = passage.indexOf(exact);
  const end = start + exact.length;
  const prefix = passage.slice(start - 24, start);
  const suffix = passage.slice(end, end + 24);
  return { value, anchor: { start, end, exact, prefix, suffix }, messages };
}

const startingNotes = [
  note("wind", "the wind turned west", [
    { author: "Maya", text: "The log says south-west. Worth a check?" },
  ]),
  note("copper", "the colour of copper", [
    { author: "Jon", text: "Beautiful. Keep this exactly as it is." },
  ]),
];

type CardProps = { item: Note; open: boolean; onSend: (text: string) => void };

function Card({ item, open, onSend }: CardProps) {
  const isNew = item.messages.length === 0;
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isNew) input.current?.focus();
  }, [isNew]);

  return (
    <li
      data-open={open || undefined}
      className="rounded-xl border border-zinc-950/10 text-sm transition-shadow data-open:border-amber-500 data-open:shadow-lg dark:border-white/15 dark:data-open:border-amber-400"
    >
      <TextReviewComment
        value={item.value}
        aria-expanded={open}
        className="grid w-full grid-cols-1 gap-2 rounded-xl p-3 text-left outline-teal-600 focus-visible:outline-2"
      >
        <span className="flex items-center justify-between gap-2 border-l-3 border-amber-400 pl-2 text-zinc-600 dark:text-zinc-400">
          <span className="min-w-0 wrap-anywhere">{item.anchor.exact}</span>
          <Portraits
            names={isNew ? ["You"] : item.messages.map(({ author }) => author)}
            size={22}
          />
        </span>
        {item.messages.map((message, index) => (
          <span key={index} className="text-zinc-800 dark:text-zinc-200">
            <b className="font-semibold text-zinc-950 dark:text-white">{message.author}</b>{" "}
            {message.text}
          </span>
        ))}
      </TextReviewComment>
      {open && (
        <form
          className="flex gap-2 px-3 pb-3"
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
            ref={input}
            name="text"
            required
            autoComplete="off"
            aria-label={`Comment on “${item.anchor.exact}”`}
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
      )}
    </li>
  );
}

export function Example() {
  const id = useId();
  const [notes, setNotes] = useState(startingNotes);
  const [selected, setSelected] = useState("");

  function send(value: string, text: string) {
    const message = { author: "You", text };
    setNotes((all) =>
      all.map((item) =>
        item.value === value ? { ...item, messages: [...item.messages, message] } : item,
      ),
    );
  }

  return (
    <TextReview
      as="div"
      className="grid w-full max-w-2xl grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_15rem]"
      annotations={notes}
      value={selected}
      onChange={setSelected}
      onCreate={(anchor) => {
        const value = crypto.randomUUID();
        setNotes((all) => [...all, { value, anchor, messages: [] }]);
        setSelected(value);
      }}
    >
      <style>
        {[
          "::highlight(comp0-text-review) { background-color: #fde68a; color: #242014; }",
          "::highlight(comp0-text-review-active) { background-color: #fbbf24; color: #242014; }",
          "@media (forced-colors: active) { ::highlight(comp0-text-review), ::highlight(comp0-text-review-active) { background-color: Highlight; color: HighlightText; } }",
        ].join("\n")}
      </style>
      <div className="grid content-start justify-items-start gap-4">
        <TextReviewPassage as="p" className="text-base leading-8 text-zinc-900 dark:text-zinc-100">
          {passage}
        </TextReviewPassage>
        <TextReviewAdd className="rounded-full border border-zinc-950/15 px-3.5 py-2 text-sm font-medium text-zinc-950 outline-teal-600 enabled:hover:bg-zinc-100 focus-visible:outline-2 disabled:text-zinc-500 dark:border-white/20 dark:text-white dark:enabled:hover:bg-white/10 dark:disabled:text-zinc-400">
          Comment on selection
        </TextReviewAdd>
        <details className="w-full text-sm text-zinc-600 dark:text-zinc-400">
          <summary className="w-fit cursor-pointer rounded outline-offset-2 outline-teal-600 focus-visible:outline-2">
            Select with the keyboard
          </summary>
          <Label htmlFor={`${id}-selection`} className="mt-3 mb-1.5 block">
            Hold Shift and press the arrow keys
          </Label>
          <TextReviewSelection
            id={`${id}-selection`}
            rows={4}
            className="block w-full rounded-lg border border-zinc-950/15 bg-transparent p-3 text-zinc-950 outline-teal-600 focus-visible:outline-2 dark:border-white/20 dark:text-white"
          />
        </details>
      </div>
      <ul aria-label="Comments" className="grid grid-cols-1 content-start gap-2">
        {notes.map((item) => (
          <Card
            key={item.value}
            item={item}
            open={item.value === selected}
            onSend={(text) => send(item.value, text)}
          />
        ))}
      </ul>
    </TextReview>
  );
}
