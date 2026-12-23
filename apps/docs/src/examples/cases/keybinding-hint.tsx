import { useEffect, useRef } from "react";
import { Button, Input, KeybindingHint, Label, TextField } from "@comp0/react";

export function Example() {
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return (
    <div className="flex w-full max-w-md flex-col gap-3 text-base sm:text-sm">
      <Button
        aria-keyshortcuts="Control+K Meta+K"
        className="flex min-h-10 items-center justify-between gap-4 rounded-lg border border-zinc-950/15 px-3 py-2 text-left outline-zinc-500 focus-visible:outline-2 dark:border-white/15 dark:outline-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs"
        onClick={() => searchRef.current?.focus()}
      >
        Search commands
        <KeybindingHint
          keys="Mod+K"
          className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 [&_[data-comp0=keybinding-key]]:rounded [&_[data-comp0=keybinding-key]]:border [&_[data-comp0=keybinding-key]]:border-zinc-950/15 [&_[data-comp0=keybinding-key]]:px-1.5 [&_[data-comp0=keybinding-key]]:py-0.5 dark:[&_[data-comp0=keybinding-key]]:border-white/15"
        />
      </Button>
      <TextField>
        <Label className="mb-1 block font-medium">Command search</Label>
        <Input
          ref={searchRef}
          className="min-h-10 w-full rounded-lg border border-zinc-500 bg-white px-3 py-2 outline-zinc-500 focus-visible:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:outline-zinc-300 shadow-xs"
        />
      </TextField>
    </div>
  );
}
