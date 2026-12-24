import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxOptGroup,
  ComboboxOption,
  ComboboxPopover,
  ComboboxTrigger,
  Label,
} from "@comp0/react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/16/solid";

export function Example() {
  return (
    <Combobox as="div" className="flex w-full max-w-xs flex-col gap-1.5" name="city">
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">City</Label>
      <div className="flex">
        <ComboboxInput
          className="w-full rounded-l-lg border border-r-0 border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-900 focus-visible:z-10 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-100 shadow-xs"
          placeholder="Filter cities"
        />
        <ComboboxTrigger className="group rounded-r-lg border border-zinc-500 bg-white px-3 text-zinc-500 outline-zinc-900 focus-visible:z-10 focus-visible:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-400 dark:outline-zinc-100">
          <ChevronDownIcon
            className="size-4 transition-transform duration-150 ease-out group-data-open:rotate-180 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </ComboboxTrigger>
      </div>
      <ComboboxEmpty className="px-1 text-sm text-zinc-600 empty:sr-only dark:text-zinc-400">
        No cities found
      </ComboboxEmpty>
      <ComboboxPopover
        placement="bottom"
        offset={4}
        className="max-h-60 not-has-[[role=option]]:hidden w-[anchor-size(width)] max-w-[anchor-size(width)] overflow-y-auto rounded-lg border-0 bg-white p-1 shadow-lg opacity-100 ring-1 ring-zinc-950/10 transition-[opacity,translate] duration-150 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none dark:bg-zinc-900 dark:ring-white/10"
      >
        <ComboboxOptGroup label="Europe">
          <div
            aria-hidden="true"
            className="px-3 pb-1 pt-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"
          >
            Europe
          </div>
          <ComboboxOption
            className="group flex items-center justify-between cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 hover:bg-zinc-100 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-950 focus-visible:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-900 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-50 dark:focus-visible:bg-zinc-900 dark:focus-visible:outline-zinc-100"
            value="Warsaw"
          >
            Warsaw
            <CheckIcon
              className="invisible size-4 group-data-selected:visible"
              aria-hidden="true"
            />
          </ComboboxOption>
          <ComboboxOption
            className="group flex items-center justify-between cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 hover:bg-zinc-100 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-950 focus-visible:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-900 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-50 dark:focus-visible:bg-zinc-900 dark:focus-visible:outline-zinc-100"
            value="Lisbon"
          >
            Lisbon
            <CheckIcon
              className="invisible size-4 group-data-selected:visible"
              aria-hidden="true"
            />
          </ComboboxOption>
        </ComboboxOptGroup>
        <ComboboxOptGroup label="Asia">
          <div
            aria-hidden="true"
            className="px-3 pb-1 pt-2 text-xs font-medium text-zinc-500 dark:text-zinc-400"
          >
            Asia
          </div>
          <ComboboxOption
            className="group flex items-center justify-between cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 hover:bg-zinc-100 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-950 focus-visible:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-900 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-50 dark:focus-visible:bg-zinc-900 dark:focus-visible:outline-zinc-100"
            value="Tokyo"
          >
            Tokyo
            <CheckIcon
              className="invisible size-4 group-data-selected:visible"
              aria-hidden="true"
            />
          </ComboboxOption>
        </ComboboxOptGroup>
      </ComboboxPopover>
    </Combobox>
  );
}
