import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@comp0/react";

export function Example() {
  return (
    <Dialog>
      <DialogTrigger className="rounded-lg px-4 py-2.5 text-sm bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:py-2 font-medium shadow-xs">
        Open dialog
      </DialogTrigger>
      <DialogContent className="contain-modal-scroll overscroll-contain backdrop:overflow-hidden backdrop:overscroll-contain m-auto w-[min(24rem,calc(100vw-2rem))] translate-y-0 rounded-xl bg-white p-6 text-zinc-900 opacity-100 shadow-2xl ring-1 ring-zinc-950/10 transition-[opacity,translate] duration-150 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none backdrop:bg-zinc-950/40 dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-none dark:ring-white/10">
        <div className="flex flex-col gap-2">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Ready to publish?
          </DialogTitle>
          <DialogDescription className="text-base text-zinc-600 sm:text-sm dark:text-zinc-400">
            This dialog is scoped to this example.
          </DialogDescription>
          <div className="flex justify-end pt-3">
            <DialogClose className="rounded-lg px-4 py-2.5 text-sm bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:py-2 font-medium shadow-xs">
              Done
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
