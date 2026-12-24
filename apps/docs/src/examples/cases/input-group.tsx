import { useRef, useState } from "react";
import { Button, Input, InputAdornment, InputGroup, Label, TextField } from "@comp0/react";
import { HashtagIcon, XMarkIcon } from "@heroicons/react/16/solid";

export function Example() {
  const [reference, setReference] = useState("INV-1042");
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="grid w-full max-w-sm grid-cols-1 gap-5 text-sm text-zinc-950 dark:text-zinc-50">
      <TextField as="div" className="grid grid-cols-1 gap-1.5">
        <Label className="font-medium">Amount in US dollars</Label>
        <InputGroup className="flex items-center gap-2 rounded-lg border border-zinc-500 bg-white px-3 shadow-xs focus-within:border-zinc-500 focus-within:ring-3 focus-within:ring-zinc-400/30 dark:border-zinc-500 dark:bg-zinc-900 dark:focus-within:border-zinc-400">
          <InputAdornment
            aria-hidden="true"
            className="cursor-text text-zinc-500 dark:text-zinc-400"
          >
            $
          </InputAdornment>
          <Input
            name="amount"
            inputMode="decimal"
            defaultValue="250.00"
            className="h-10 min-w-0 flex-1 bg-transparent text-base tabular-nums outline-hidden sm:text-sm"
          />
          <InputAdornment
            aria-hidden="true"
            className="cursor-text border-l border-zinc-200 pl-3 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
          >
            USD
          </InputAdornment>
        </InputGroup>
      </TextField>
      <TextField
        as="div"
        className="grid grid-cols-1 gap-1.5"
        value={reference}
        onChange={setReference}
      >
        <Label className="font-medium">Invoice reference</Label>
        <InputGroup className="flex items-center gap-2 rounded-lg border border-zinc-500 bg-white pr-1 pl-3 shadow-xs focus-within:border-zinc-500 focus-within:ring-3 focus-within:ring-zinc-400/30 dark:border-zinc-500 dark:bg-zinc-900 dark:focus-within:border-zinc-400">
          <InputAdornment
            aria-hidden="true"
            className="cursor-text text-zinc-500 dark:text-zinc-400"
          >
            <HashtagIcon className="size-4" />
          </InputAdornment>
          <Input
            ref={input}
            name="reference"
            placeholder="INV-0000"
            className="h-10 min-w-0 flex-1 bg-transparent text-base outline-hidden sm:text-sm"
          />
          {reference && (
            <Button
              aria-label="Clear invoice reference"
              className="grid size-8 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-500 dark:text-zinc-400 dark:hover:bg-zinc-800"
              onClick={() => {
                setReference("");
                input.current?.focus();
              }}
            >
              <XMarkIcon aria-hidden="true" className="size-4" />
            </Button>
          )}
        </InputGroup>
      </TextField>
    </div>
  );
}
