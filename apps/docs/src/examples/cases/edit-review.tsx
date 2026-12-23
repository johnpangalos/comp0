import { useState } from "react";
import {
  applyEdit,
  diffEdits,
  EditReview,
  EditReviewAccept,
  EditReviewChange,
  EditReviewItem,
  EditReviewPassage,
  EditReviewReject,
  type EditReviewEdit,
} from "@comp0/react";

const original =
  "We left the harbour at six, just as the wind turned. The lighthouse came on and the bay was very orange. Nobody wanted to head home.";
const rewritten =
  "We sailed from the harbour at six, just as the wind turned. The lighthouse came on and the bay glowed copper. Nobody wanted to say we should head home.";

const start = { text: original, edits: diffEdits(original, rewritten) };

function describe({ anchor, replacement }: EditReviewEdit) {
  if (anchor.exact === "") return `Insert ${replacement.trim()}`;
  if (replacement === "") return `Delete ${anchor.exact.trim()}`;
  return `Replace ${anchor.exact.trim()} with ${replacement.trim()}`;
}

export function Example() {
  const [draft, setDraft] = useState<{ text: string; edits: readonly EditReviewEdit[] }>(start);

  return (
    <div className="grid w-full max-w-lg gap-4">
      <EditReview
        text={draft.text}
        edits={draft.edits}
        onAccept={(value) => setDraft(applyEdit(draft.text, draft.edits, value))}
        onReject={(value) =>
          setDraft({ ...draft, edits: draft.edits.filter((edit) => edit.value !== value) })
        }
      >
        <EditReviewPassage className="rounded-2xl border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900 p-4 text-base/7 text-zinc-800 outline-zinc-500 focus-visible:outline-2 dark:text-zinc-200 [&_[data-selected]]:rounded-sm [&_[data-selected]]:ring-2 [&_[data-selected]]:ring-teal-600 [&_del]:bg-rose-100 [&_del]:text-rose-900 [&_ins]:bg-emerald-100 [&_ins]:text-emerald-900 dark:[&_del]:bg-rose-950 dark:[&_del]:text-rose-200 dark:[&_ins]:bg-emerald-950 dark:[&_ins]:text-emerald-200" />
        <div className="grid gap-2">
          {draft.edits.map((edit) => (
            <EditReviewItem
              key={edit.value}
              value={edit.value}
              aria-label={describe(edit)}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-950/10 p-3 outline-zinc-500 focus-visible:outline-2 data-selected:border-teal-600 dark:border-white/10 dark:data-selected:border-teal-400"
            >
              <EditReviewChange className="min-w-0 text-sm text-zinc-900 dark:text-zinc-100 [&_del]:text-zinc-600 dark:[&_del]:text-zinc-400 [&_ins]:font-medium" />
              <span className="ml-auto flex gap-2">
                <EditReviewReject className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800">
                  Keep
                </EditReviewReject>
                <EditReviewAccept className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white shadow-xs outline-offset-2 outline-zinc-500 hover:bg-zinc-800 focus-visible:outline-2 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200">
                  Accept
                </EditReviewAccept>
              </span>
            </EditReviewItem>
          ))}
        </div>
      </EditReview>
      <button
        type="button"
        onClick={() => setDraft(start)}
        className="justify-self-start rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800"
      >
        Start over
      </button>
    </div>
  );
}
