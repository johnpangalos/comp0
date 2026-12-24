import { Description, Input, Label, TextField } from "@comp0/react";

export function Example() {
  return (
    <TextField as="div" className="flex w-full max-w-xs flex-col gap-1.5">
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Email</Label>
      <Input
        className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
      />
      <Description className="text-sm text-zinc-600 dark:text-zinc-400">
        We only use this for receipts.
      </Description>
    </TextField>
  );
}
