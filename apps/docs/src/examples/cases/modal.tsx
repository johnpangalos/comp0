import {
  Button,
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
        Edit profile
      </DialogTrigger>
      <DialogContent
        unmountOnClose
        className="m-auto w-[min(28rem,calc(100vw-2rem))] translate-y-0 rounded-xl bg-white p-5 text-zinc-900 opacity-100 shadow-2xl ring-1 ring-zinc-950/10 transition-[opacity,translate] duration-150 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none backdrop:bg-zinc-950/40 dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-none dark:ring-white/10"
      >
        <form method="dialog" className="grid gap-4">
          <div className="grid gap-1">
            <DialogTitle className="text-lg font-semibold">Edit profile</DialogTitle>
            <DialogDescription className="text-base text-zinc-600 sm:text-sm dark:text-zinc-400">
              Update the name shown to your teammates.
            </DialogDescription>
          </div>
          <label className="grid gap-1.5 text-lg font-semibold tracking-tight">
            Display name
            <input
              className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2.5 font-normal outline-zinc-500 focus-visible:outline-2 sm:py-2 dark:border-white/10 dark:bg-zinc-950 dark:outline-zinc-300 shadow-xs"
              defaultValue="Ada Lovelace"
              name="displayName"
              autoComplete="name"
            />
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <DialogClose className="rounded-lg border border-zinc-950/10 px-3 py-2.5 text-sm sm:py-2 dark:border-white/10 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
              Cancel
            </DialogClose>
            <Button
              className="rounded-lg px-4 py-2.5 text-sm bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:py-2 font-medium shadow-xs"
              type="submit"
            >
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
