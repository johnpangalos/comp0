import {
  AlertDialog,
  AlertDialogContent,
  DialogClose,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@comp0/react";

export function Example() {
  return (
    <AlertDialog>
      <DialogTrigger className="rounded-lg border border-red-950/10 px-3 py-2.5 text-sm text-red-700 sm:py-2 dark:border-red-200/10 dark:text-red-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
        Delete draft
      </DialogTrigger>
      <AlertDialogContent className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-xl bg-white p-6 text-zinc-900 shadow-2xl ring-1 ring-red-950/10 backdrop:bg-zinc-950/40 dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-none dark:ring-red-200/10">
        <div className="flex flex-col gap-2">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Delete this draft?
          </DialogTitle>
          <DialogDescription className="text-base text-zinc-600 sm:text-sm dark:text-zinc-400">
            This action cannot be undone.
          </DialogDescription>
          <div className="flex justify-end gap-2 pt-3">
            <DialogClose className="rounded-lg border border-zinc-950/10 px-3 py-2.5 text-sm text-zinc-800 sm:py-2 dark:border-white/10 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
              Cancel
            </DialogClose>
            <DialogClose className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-red-700 sm:py-2">
              Delete
            </DialogClose>
          </div>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
