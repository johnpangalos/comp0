import { useState } from "react";
import { Button, FieldError, Input, Label, TextField } from "@comp0/react";

export function Example() {
  const [sent, setSent] = useState("");
  return (
    <form
      className="flex w-full max-w-xs flex-col items-start gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("email")));
      }}
    >
      <TextField as="div" required validate="native" className="flex w-full flex-col gap-1.5">
        <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Work email</Label>
        <Input
          className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-500 focus-visible:outline-2 data-invalid:border-red-600 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 dark:data-invalid:border-red-400 shadow-xs"
          name="email"
          type="email"
          autoComplete="email"
        />
        <FieldError className="text-sm text-red-700 dark:text-red-300" />
      </TextField>
      <Button
        type="submit"
        className="rounded-lg px-4 py-2.5 text-sm bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:py-2 font-medium shadow-xs"
      >
        Subscribe
      </Button>
      <output className="text-sm text-zinc-600 dark:text-zinc-400">
        {sent && `Updates will go to ${sent}.`}
      </output>
    </form>
  );
}
