import { useState } from "react";
import { Label, SearchField, SearchFieldClear, SearchFieldInput } from "@comp0/react";
import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/16/solid";

export function Example() {
  // The count makes a repeated search new content, so it is announced again.
  const [search, setSearch] = useState({ query: "", count: 0 });

  return (
    <SearchField
      as="div"
      className="flex w-full max-w-xs flex-col gap-2"
      onSubmit={(query) => setSearch(({ count }) => ({ query, count: count + 1 }))}
    >
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Search</Label>
      <div className="relative">
        <MagnifyingGlassIcon
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400"
          aria-hidden="true"
        />
        <SearchFieldInput
          className="w-full rounded-lg border border-zinc-500 bg-white py-2.5 pr-11 pl-9 text-base text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 [&::-webkit-search-cancel-button]:hidden shadow-xs"
          name="query"
          placeholder="Press Enter"
        />
        <SearchFieldClear
          aria-label="Clear search"
          className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 outline-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-2 dark:text-zinc-400 dark:outline-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <XMarkIcon className="size-4" aria-hidden="true" />
        </SearchFieldClear>
      </div>
      <output className="text-base text-zinc-600 empty:absolute sm:text-sm dark:text-zinc-400">
        {search.query && <span key={search.count}>Searching for “{search.query}”</span>}
      </output>
    </SearchField>
  );
}
