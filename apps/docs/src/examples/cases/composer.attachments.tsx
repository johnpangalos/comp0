import { useEffect, useState } from "react";
import { ArrowUpIcon, PaperClipIcon, XMarkIcon } from "@heroicons/react/16/solid";
import {
  Composer,
  ComposerAttach,
  ComposerAttachment,
  ComposerAttachmentRemove,
  ComposerAttachments,
  ComposerInput,
  ComposerSend,
  DropZone,
  Status,
} from "@comp0/react";

type Attached = { id: string; name: string; ready: boolean };

let nextId = 0;

const starting: Attached[] = [{ id: "ferry", name: "ferry-ticket.png", ready: true }];

export function Example() {
  const [files, setFiles] = useState(starting);
  const [status, setStatus] = useState("Paste, drop, or pick images.");
  const uploading = files.some((file) => !file.ready);

  // Stands in for an upload.
  useEffect(() => {
    if (!uploading) return;
    const timer = setTimeout(() => {
      setFiles((all) => all.map((file) => ({ ...file, ready: true })));
      setStatus("Files ready.");
    }, 1500);
    return () => clearTimeout(timer);
  }, [uploading]);

  const attach = (added: File[]) => {
    setStatus("Uploading.");
    setFiles((all) => [
      ...all,
      ...added.map((file) => ({ id: `file-${nextId++}`, name: file.name, ready: false })),
    ]);
  };

  return (
    <div className="grid w-full max-w-lg grid-cols-1 gap-2">
      <DropZone accept="image/*" onDrop={attach} className="group">
        <Composer
          accept="image/*"
          onAttach={attach}
          onAttachRejected={() => setStatus("Only images can be attached.")}
          onSend={(text) => {
            setStatus(`Sent. Files: ${files.length}.${text ? ` Text: “${text}”.` : ""}`);
            setFiles([]);
          }}
          className="grid grid-cols-1 gap-2 rounded-3xl border border-zinc-950/15 bg-white p-2 shadow-sm group-data-accept:border-teal-600 group-data-reject:border-red-600 focus-within:border-teal-600 dark:border-white/20 dark:bg-zinc-800 dark:focus-within:border-teal-400"
        >
          <ComposerAttachments
            aria-label="Attached files"
            onRemove={(id) => setFiles((all) => all.filter((file) => file.id !== id))}
            className="flex flex-wrap gap-2 px-1 empty:hidden"
          >
            {files.map((file) => (
              <ComposerAttachment
                key={file.id}
                value={file.id}
                status={file.ready ? "ready" : "uploading"}
                className="flex max-w-full items-center gap-1 rounded-xl bg-zinc-100 py-1 pr-1 pl-3 text-sm text-zinc-900 dark:bg-zinc-700 dark:text-zinc-100"
              >
                <span className="min-w-0 wrap-anywhere">{file.name}</span>
                {!file.ready && <span className="text-zinc-600 dark:text-zinc-300">uploading</span>}
                <ComposerAttachmentRemove
                  aria-label={`Remove ${file.name}`}
                  className="grid size-7 shrink-0 place-items-center rounded-lg outline-zinc-500 hover:bg-zinc-200 focus-visible:outline-2 dark:outline-zinc-300 dark:hover:bg-zinc-600"
                >
                  <XMarkIcon className="size-4" />
                </ComposerAttachmentRemove>
              </ComposerAttachment>
            ))}
          </ComposerAttachments>
          <div className="flex items-end gap-1">
            <ComposerAttach className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-zinc-700 hover:bg-zinc-100 has-focus-visible:outline-2 has-focus-visible:outline-zinc-500 dark:text-zinc-200 dark:hover:bg-zinc-700">
              <PaperClipIcon className="size-5" />
              <span className="sr-only">Attach images</span>
            </ComposerAttach>
            <ComposerInput
              aria-label="Message"
              placeholder="Add a message"
              className="max-h-40 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2 py-2 text-base text-zinc-950 outline-none field-sizing-content placeholder:text-zinc-500 dark:text-white dark:placeholder:text-zinc-400"
            />
            <ComposerSend
              aria-label="Send"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-900 text-white shadow-xs outline-offset-2 outline-zinc-500 hover:bg-zinc-800 focus-visible:outline-2 disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400"
            >
              <ArrowUpIcon className="size-5" />
            </ComposerSend>
          </div>
        </Composer>
      </DropZone>
      <Status className="px-5 text-sm text-zinc-600 dark:text-zinc-400">{status}</Status>
    </div>
  );
}
