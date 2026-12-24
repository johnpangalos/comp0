import {
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuGroup,
  MenuSeparator,
  MenuTrigger,
} from "@comp0/react";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/16/solid";

export function Example() {
  return (
    <Menu>
      <MenuTrigger className="inline-flex items-center gap-2 rounded-lg border border-zinc-950/10 px-3 py-2.5 text-sm text-zinc-800 select-none sm:py-2 dark:border-white/10 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
        Actions{" "}
        <ChevronDownIcon aria-hidden="true" className="size-4 text-zinc-500 dark:text-zinc-400" />
      </MenuTrigger>
      <MenuPopover
        placement="bottom start"
        offset={8}
        className="w-44 rounded-lg border-0 bg-white p-1 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
      >
        <MenuList>
          <MenuGroup aria-label="Document" className="grid">
            <MenuItem
              className="w-full rounded-md px-2 py-2.5 text-left text-sm text-zinc-800 select-none hover:bg-zinc-100 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800"
              value="rename"
            >
              Rename
            </MenuItem>
            <MenuItem
              className="w-full rounded-md px-2 py-2.5 text-left text-sm text-zinc-800 select-none hover:bg-zinc-100 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800"
              value="duplicate"
            >
              Duplicate
            </MenuItem>
          </MenuGroup>
          <MenuSeparator className="my-1 h-px bg-zinc-950/10 dark:bg-white/10" />
          <Menu>
            <MenuTrigger className="flex w-full items-center justify-between rounded-md px-2 py-2.5 text-left text-base text-zinc-800 select-none hover:bg-zinc-100 sm:py-1.5 sm:text-sm dark:text-zinc-100 dark:hover:bg-zinc-800">
              Share to{" "}
              <ChevronRightIcon
                className="size-4 text-zinc-500 dark:text-zinc-400"
                aria-hidden="true"
              />
            </MenuTrigger>
            <MenuPopover
              placement="right top"
              offset={4}
              className="w-40 rounded-lg border-0 bg-white p-1 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
            >
              <MenuList>
                <MenuItem
                  className="w-full rounded-md px-2 py-2.5 text-left text-sm text-zinc-800 select-none hover:bg-zinc-100 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  value="email"
                >
                  Email
                </MenuItem>
                <MenuItem
                  className="w-full rounded-md px-2 py-2.5 text-left text-sm text-zinc-800 select-none hover:bg-zinc-100 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  value="copy-link"
                >
                  Copy link
                </MenuItem>
              </MenuList>
            </MenuPopover>
          </Menu>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
