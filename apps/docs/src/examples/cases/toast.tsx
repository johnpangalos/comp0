import { Button, Toast, ToastClose, ToastProvider, ToastRegion, useToast } from "@comp0/react";
import { XMarkIcon } from "@heroicons/react/16/solid";

function Triggers() {
  const { notify, update } = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        className="rounded-lg px-4 py-2.5 text-sm bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:py-2 font-medium shadow-xs"
        onClick={() => notify("Saved")}
      >
        Save
      </Button>
      <Button
        className="rounded-lg border border-zinc-950/10 px-3 py-2.5 text-sm text-zinc-800 sm:py-2 dark:border-white/10 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs"
        onClick={() => {
          const id = notify("Uploading photo", { timeout: null });
          setTimeout(() => update(id, "Photo uploaded", { timeout: 6000 }), 1500);
        }}
      >
        Upload
      </Button>
      <Button
        className="rounded-lg border border-red-950/10 px-3 py-2.5 text-sm text-red-700 sm:py-2 dark:border-red-200/10 dark:text-red-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs"
        onClick={() =>
          notify("Connection lost. Changes stopped syncing.", { kind: "alert", timeout: null })
        }
      >
        Go offline
      </Button>
    </div>
  );
}

export function Example() {
  return (
    <ToastProvider>
      <Triggers />
      <ToastRegion className="inset-auto right-4 bottom-4 m-0 flex w-72 flex-col gap-2 border-0 bg-transparent p-0">
        {(toast) => (
          <Toast
            toast={toast}
            className="flex items-start justify-between gap-3 rounded-lg border border-zinc-950/10 bg-white p-3 text-base text-zinc-900 shadow-lg sm:text-sm data-[kind=alert]:border-red-600/30 data-[kind=alert]:text-red-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-50 dark:data-[kind=alert]:border-red-400/30 dark:data-[kind=alert]:text-red-300"
          >
            <span>{toast.content}</span>
            <ToastClose className="rounded-md p-0.5 text-zinc-500 hover:bg-zinc-950/10 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100">
              <XMarkIcon className="size-4" aria-hidden="true" />
            </ToastClose>
          </Toast>
        )}
      </ToastRegion>
    </ToastProvider>
  );
}
