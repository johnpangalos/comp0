import {
  Label,
  Select,
  SelectOptGroup,
  SelectOption,
  SelectPopover,
  SelectTrigger,
  SelectValue,
} from "@comp0/react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/16/solid";

export function Example() {
  return (
    <Select
      as="div"
      className="flex w-full max-w-xs flex-col gap-1.5"
      defaultValue="medium"
      name="size"
    >
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Size</Label>
      <SelectTrigger className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-left text-sm text-zinc-950 outline-zinc-900 focus-visible:outline-2 sm:py-2 dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
        <SelectValue />
        <ChevronDownIcon
          className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400"
          aria-hidden="true"
        />
      </SelectTrigger>
      <SelectPopover
        placement="bottom"
        offset={4}
        className="max-h-60 w-[anchor-size(width)] max-w-[anchor-size(width)] overflow-y-auto rounded-lg border-0 bg-white p-1 opacity-100 shadow-lg ring-1 ring-zinc-950/10 transition-[opacity,translate] duration-150 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
      >
        <SelectOptGroup label="Standard sizes">
          <div
            aria-hidden="true"
            className="px-3 pb-1 pt-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"
          >
            Standard sizes
          </div>
          <SelectOption
            className="group flex items-center justify-between cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 hover:bg-zinc-100 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-950 focus-visible:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-900 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-50 dark:focus-visible:bg-zinc-900 dark:focus-visible:outline-zinc-100"
            value="small"
          >
            Small
            <CheckIcon
              className="invisible size-4 group-data-selected:visible"
              aria-hidden="true"
            />
          </SelectOption>
          <SelectOption
            className="group flex items-center justify-between cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 hover:bg-zinc-100 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-950 focus-visible:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-900 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-50 dark:focus-visible:bg-zinc-900 dark:focus-visible:outline-zinc-100"
            value="medium"
          >
            Medium
            <CheckIcon
              className="invisible size-4 group-data-selected:visible"
              aria-hidden="true"
            />
          </SelectOption>
        </SelectOptGroup>
        <SelectOptGroup label="Extended sizes">
          <div
            aria-hidden="true"
            className="px-3 pb-1 pt-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"
          >
            Extended sizes
          </div>
          <SelectOption
            className="group flex items-center justify-between cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 hover:bg-zinc-100 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-950 focus-visible:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-900 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-50 dark:focus-visible:bg-zinc-900 dark:focus-visible:outline-zinc-100"
            value="large"
          >
            Large
            <CheckIcon
              className="invisible size-4 group-data-selected:visible"
              aria-hidden="true"
            />
          </SelectOption>
        </SelectOptGroup>
      </SelectPopover>
    </Select>
  );
}
