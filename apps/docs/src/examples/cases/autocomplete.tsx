import {
  Autocomplete,
  AutocompleteEmpty,
  Label,
  ListBox,
  ListBoxOption,
  SearchField,
  SearchFieldInput,
  containsText,
} from "@comp0/react";

const destinations = ["Lisbon", "Reykjavík", "Singapore", "Tokyo", "Warsaw"];

export function Example() {
  return (
    <Autocomplete filter={containsText}>
      <SearchField as="div" className="flex w-full max-w-xs flex-col gap-1.5">
        <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Destination</Label>
        <SearchFieldInput
          autoComplete="off"
          className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-900 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-100 shadow-xs"
          name="destination"
          placeholder="Search cities"
        />
        <ListBox
          aria-label="Destinations"
          className="max-h-60 empty:hidden overflow-y-auto rounded-lg border border-zinc-950/10 bg-white p-1 dark:border-white/10 dark:bg-zinc-900"
        >
          {destinations.map((destination) => (
            <ListBoxOption
              key={destination}
              className="cursor-pointer rounded-md px-2 py-2.5 text-base text-zinc-800 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-800 data-selected:bg-zinc-100 data-selected:text-zinc-800 sm:py-1.5 sm:text-sm dark:text-zinc-100 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-100 dark:data-selected:bg-zinc-800 dark:data-selected:text-zinc-100"
              value={destination.toLocaleLowerCase()}
            >
              {destination}
            </ListBoxOption>
          ))}
        </ListBox>
        <AutocompleteEmpty className="px-1 text-sm text-zinc-600 empty:sr-only dark:text-zinc-400">
          No destinations found
        </AutocompleteEmpty>
      </SearchField>
    </Autocomplete>
  );
}
