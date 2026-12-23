import { CharacterCount, Label, TextArea, TextField } from "@comp0/react";

export function Example() {
  return (
    <TextField as="div" defaultValue="" className="block w-full max-w-md text-base sm:text-sm">
      <Label className="mb-1 block font-medium text-zinc-950 dark:text-white">
        Short biography
      </Label>
      <TextArea
        name="biography"
        maxLength={160}
        rows={5}
        className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2 outline-zinc-500 focus-visible:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:outline-zinc-300 shadow-xs"
      />
      <CharacterCount
        maxLength={160}
        className="mt-1 block text-zinc-600 data-limit-reached:font-semibold data-limit-reached:text-amber-700 dark:text-zinc-400 dark:data-limit-reached:text-amber-300"
      />
    </TextField>
  );
}
