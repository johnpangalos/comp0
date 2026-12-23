import { useEffect, useState } from "react";
import { ArrowDownIcon } from "@heroicons/react/16/solid";
import {
  Message,
  MessageAuthor,
  MessageContent,
  Messages,
  MessagesFollow,
  MessagesLatest,
  MessagesViewport,
} from "@comp0/react";

const reply =
  "The 08:15 leaves from platform two and reaches the harbour at 11:20. That gives you forty minutes before the ferry, which boards from the north pier. Bring the printed ticket, since the scanner there does not read phones. If you miss it, the next sailing is at 15:30.".split(
    " ",
  );

const history = [
  { from: "user", text: "How do I get to the noon ferry on Saturday?" },
  { from: "assistant", text: "By train. Two of them arrive in time, the 07:05 and the 08:15." },
  { from: "user", text: "The later one, please. What should I know?" },
] as const;

export function Example() {
  const [turns, setTurns] = useState(1);
  const [words, setWords] = useState(0);
  const writing = words < reply.length;

  useEffect(() => {
    if (!writing) return;
    const timer = setTimeout(() => setWords((count) => count + 1), 90);
    return () => clearTimeout(timer);
  }, [writing, words]);

  return (
    <div className="grid w-full max-w-md gap-3">
      <MessagesFollow as="div" className="relative">
        <MessagesViewport
          aria-label="Travel chat"
          className="h-72 overflow-y-auto rounded-2xl border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900 p-4 outline-zinc-500 focus-visible:outline-2"
        >
          <Messages aria-label="Messages" busy={writing} className="flex flex-col gap-3">
            {Array.from({ length: turns }, (_, turn) => [
              ...history.map(({ from, text }, index) => (
                <Message
                  key={`${turn}-${index}`}
                  from={from}
                  className="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm data-[from=assistant]:self-start data-[from=assistant]:bg-zinc-100 data-[from=assistant]:text-zinc-900 data-[from=user]:self-end data-[from=user]:bg-teal-700 data-[from=user]:text-white dark:data-[from=assistant]:bg-zinc-800 dark:data-[from=assistant]:text-zinc-100"
                >
                  <MessageAuthor className="sr-only">
                    {from === "user" ? "You" : "Travel desk"}
                  </MessageAuthor>
                  <MessageContent>{text}</MessageContent>
                </Message>
              )),
              <Message
                key={`${turn}-reply`}
                from="assistant"
                status={writing && turn === turns - 1 ? "streaming" : "complete"}
                className="max-w-[85%] self-start rounded-2xl bg-zinc-100 px-4 py-2.5 text-sm text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <MessageAuthor className="sr-only">Travel desk</MessageAuthor>
                <MessageContent>
                  {(turn === turns - 1 ? reply.slice(0, words) : reply).join(" ")}
                </MessageContent>
              </Message>,
            ])}
          </Messages>
        </MessagesViewport>
        <MessagesLatest className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white shadow-lg outline-offset-2 outline-zinc-500 focus-visible:outline-2 dark:bg-zinc-50 dark:text-zinc-900">
          {(unseen) => (
            <>
              <ArrowDownIcon className="size-4" />
              {unseen === 0 ? "Latest" : `${unseen} new`}
            </>
          )}
        </MessagesLatest>
      </MessagesFollow>
      <button
        type="button"
        onClick={() => {
          setTurns((count) => count + 1);
          setWords(0);
        }}
        className="justify-self-start rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800 disabled:opacity-50"
      >
        Ask again
      </button>
    </div>
  );
}
