import { useState } from "react";
import {
  Autocomplete,
  Label,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  SearchField,
  SearchFieldInput,
  containsText,
} from "@comp0/react";

const commands = ["Archive conversation", "Assign to me", "Mark as unread", "Move to inbox"];

export function Example() {
  const [open, setOpen] = useState(false);
  const [lastCommand, setLastCommand] = useState("");

  return (
    <Autocomplete disableAutoFocusFirst filter={containsText}>
      <div className="flex w-full max-w-xs flex-col items-start gap-1.5">
        <Menu open={open} onOpenChange={setOpen}>
          <MenuTrigger
            aria-controls="command-search"
            aria-haspopup="dialog"
            className="rounded-lg border border-zinc-950/10 px-3 py-2 text-sm text-zinc-800 dark:border-white/10 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs"
          >
            Commands
          </MenuTrigger>
          <MenuPopover
            id="command-search"
            role="dialog"
            aria-label="Command search"
            className="w-64 rounded-lg border-0 bg-white p-2 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
            offset={4}
            placement="bottom start"
          >
            <SearchField as="div" className="flex flex-col gap-1.5 pb-2">
              <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Find a command
              </Label>
              <SearchFieldInput
                autoComplete="off"
                className="w-full rounded-lg border border-zinc-950/10 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-900 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-100 shadow-xs"
                placeholder="Type to filter"
              />
            </SearchField>
            <MenuList aria-label="Matching commands">
              {commands.map((command) => (
                <MenuItem
                  key={command}
                  className="w-full rounded-md px-2 py-2.5 text-left text-sm text-zinc-800 select-none hover:bg-zinc-100 data-active:bg-zinc-100 data-active:text-zinc-800 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-100"
                  onClick={() => setLastCommand(command)}
                  value={command}
                >
                  {command}
                </MenuItem>
              ))}
            </MenuList>
          </MenuPopover>
        </Menu>
        {lastCommand && (
          <p className="text-base text-zinc-600 sm:text-sm dark:text-zinc-400">Ran {lastCommand}</p>
        )}
      </div>
    </Autocomplete>
  );
}
