import { useState } from "react";
import { Portraits } from "../portraits.js";
import {
  Composer,
  ComposerInput,
  ComposerSend,
  Discussion,
  DiscussionComment,
  DiscussionList,
  DiscussionReopen,
  DiscussionReplies,
  DiscussionResolve,
  DiscussionTrigger,
} from "@comp0/react";

type Comment = { author: string; text: string };
type Thread = { quote: string; comments: Comment[] };

const threads: Thread[] = [
  {
    quote: "the wind turned west",
    comments: [
      { author: "Maya", text: "The log says south-west. Worth a check?" },
      { author: "Jon", text: "Good catch, I will look it up." },
    ],
  },
  {
    quote: "the colour of copper",
    comments: [{ author: "Priya", text: "Beautiful. Keep this exactly as it is." }],
  },
];

function CommentBody({ author, text }: Comment) {
  return (
    <DiscussionComment className="flex gap-2.5 text-sm text-zinc-800 dark:text-zinc-200">
      <Portraits names={[author]} size={26} />
      <p className="min-w-0 pt-0.5">
        <b className="font-semibold text-zinc-950 dark:text-white">{author}</b> {text}
      </p>
    </DiscussionComment>
  );
}

function ThreadCard({ quote, comments }: Thread) {
  const [added, setAdded] = useState<Comment[]>([]);
  const [first, ...rest] = comments;
  const replies = [...rest, ...added];

  return (
    <Discussion
      aria-label={`On “${quote}”`}
      className="group grid gap-3 rounded-2xl border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900 p-4 outline-zinc-500 focus-visible:outline-2 data-resolved:bg-zinc-50 dark:data-resolved:bg-zinc-950"
    >
      <p className="border-l-3 border-amber-400 pl-2 text-sm text-zinc-600 dark:text-zinc-400">
        {quote}
      </p>
      <CommentBody {...first!} />
      <DiscussionReplies className="grid gap-3 border-l border-zinc-950/10 pl-4 dark:border-white/15">
        {replies.map((comment, index) => (
          <CommentBody key={index} {...comment} />
        ))}
        <Composer
          onSend={(text) => setAdded((all) => [...all, { author: "You", text }])}
          className="flex gap-2"
        >
          <ComposerInput
            aria-label={`Reply on “${quote}”`}
            placeholder="Reply"
            className="min-w-0 flex-1 resize-none rounded-lg border border-zinc-950/15 bg-transparent px-3 py-2 text-base text-zinc-950 outline-zinc-500 field-sizing-content placeholder:text-zinc-500 focus-visible:outline-2 sm:text-sm dark:border-white/20 dark:text-white dark:placeholder:text-zinc-400"
          />
          <ComposerSend className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white shadow-xs outline-offset-2 outline-zinc-500 hover:bg-zinc-800 focus-visible:outline-2 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 disabled:opacity-50">
            Send
          </ComposerSend>
        </Composer>
      </DiscussionReplies>
      <div className="flex flex-wrap justify-between gap-2">
        <DiscussionTrigger className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800">
          {replies.length === 1 ? "1 reply" : `${replies.length} replies`}
        </DiscussionTrigger>
        <DiscussionResolve className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800">
          Resolve
        </DiscussionResolve>
        <DiscussionReopen className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800">
          Reopen
        </DiscussionReopen>
      </div>
    </Discussion>
  );
}

export function Example() {
  return (
    <DiscussionList aria-label="Comments" className="grid w-full max-w-md gap-3 outline-none">
      {threads.map((thread) => (
        <ThreadCard key={thread.quote} {...thread} />
      ))}
    </DiscussionList>
  );
}
