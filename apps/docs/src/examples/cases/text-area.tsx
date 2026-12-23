import { Label, TextArea, TextField } from "@comp0/react";

export function Example() {
  return (
    <TextField as="div" className="flex max-w-xs flex-col gap-1.5">
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Feedback</Label>
      <TextArea
        className="min-h-20 max-h-48 w-full overflow-y-auto rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-500 field-sizing-content focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
        name="feedback"
        placeholder="Tell us what you think."
        rows={3}
      />
    </TextField>
  );
}
