import { useState } from "react";
import {
  Button,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  SplitButton,
} from "@comp0/react";
import { ChevronDownIcon } from "@heroicons/react/16/solid";

export function Example() {
  const [message, setMessage] = useState("");

  return (
    <div className="grid justify-items-center gap-2">
      <SplitButton aria-label="Save" className="inline-flex items-stretch rounded-md shadow-sm">
        <Button
          onClick={() => setMessage("Saved")}
          className="rounded-l-md px-4 py-2.5 text-sm bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 data-focus-visible:outline data-focus-visible:-outline-offset-2 data-focus-visible:outline-2 data-focus-visible:outline-white dark:data-focus-visible:outline-zinc-900 sm:py-2 font-medium"
        >
          Save
        </Button>
        <Menu>
          <MenuTrigger
            aria-label="More save options"
            className="flex items-center rounded-r-md border-l border-white/30 px-2 bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-white dark:border-zinc-800/20 dark:focus-visible:outline-zinc-900 font-medium"
          >
            <ChevronDownIcon className="size-4" aria-hidden="true" />
          </MenuTrigger>
          <MenuPopover
            placement="bottom end"
            offset={8}
            className="w-44 rounded-lg border-0 bg-white p-1 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
          >
            <MenuList>
              <MenuItem
                onClick={() => setMessage("Choose a file name")}
                value="save-as"
                className="w-full rounded-md px-2 py-2.5 text-left text-sm text-zinc-800 select-none hover:bg-zinc-100 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Save as…
              </MenuItem>
              <MenuItem
                onClick={() => setMessage("Copy saved")}
                value="save-copy"
                className="w-full rounded-md px-2 py-2.5 text-left text-sm text-zinc-800 select-none hover:bg-zinc-100 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Save a copy…
              </MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
      </SplitButton>
      <output className="empty:sr-only text-sm text-zinc-600 dark:text-zinc-400">{message}</output>
    </div>
  );
}
