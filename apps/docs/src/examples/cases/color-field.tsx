import { Description, Label, TextField } from "@comp0/react";
import { ColorField } from "@comp0/react";

export function Example() {
  return (
    <TextField as="div" defaultValue="#0d9488" className="flex w-full max-w-xs flex-col gap-1.5">
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Accent color</Label>
      <ColorField
        name="accent"
        className="h-11 w-20 rounded-lg border border-zinc-500 bg-white p-1 outline-zinc-500 focus-visible:outline-2 sm:h-9 dark:border-zinc-500 dark:bg-zinc-900 dark:outline-zinc-300 shadow-xs"
      />
      <Description className="text-sm text-zinc-600 dark:text-zinc-400">
        Hex sRGB only; the browser picker cannot store transparency.
      </Description>
    </TextField>
  );
}
