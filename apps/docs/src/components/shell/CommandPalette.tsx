"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  Button,
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxOption,
  ComboboxPopover,
  Dialog,
  DialogContent,
} from "@comp0/react";
import type { DocsNavigationData, PaletteEntry } from "./types.js";

/**
 * Case-insensitive subsequence match: every character of the query appears in
 * the text in order, so "clnd" matches "Calendar".
 */
export function fuzzyMatch(textValue: string, inputValue: string): boolean {
  const text = textValue.toLowerCase();
  const query = inputValue.toLowerCase();
  let from = 0;
  for (const char of query) {
    const index = text.indexOf(char, from);
    if (index === -1) return false;
    from = index + 1;
  }
  return true;
}

export type CommandPaletteProps = {
  navigation: DocsNavigationData;
  exampleEntries: PaletteEntry[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CommandPalette({
  navigation,
  exampleEntries,
  open,
  onOpenChange,
}: CommandPaletteProps) {
  const entries = [
    ...navigation.componentGroups.flatMap((group) =>
      group.components.map((component) => ({
        route: `/components/${component.slug}`,
        title: component.title,
        group: group.title,
      })),
    ),
    ...navigation.lessons.map((lesson) => ({
      route: `/learn/${lesson.slug}`,
      title: lesson.title,
      group: "Learn",
    })),
    ...navigation.genui.map((page) => ({
      route: `/genui/${page.slug}`,
      title: page.slug === "overview" ? "GenUI overview" : page.title,
      group: "GenUI",
    })),
    ...exampleEntries,
  ];
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  // Selecting an option makes the Combobox echo the option title back through
  // onInputChange after our onChange handler runs; resetting on close keeps
  // the next open starting from an empty query.
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const goto = (route: string) => {
    if (!route) return;
    onOpenChange(false);
    void navigate(route);
  };

  const results = entries.filter((entry) => query === "" || fuzzyMatch(entry.title, query));

  const keepResultsOpen = () => {
    // The results panel stays open for the palette's whole lifetime. Escape
    // closes the dialog from the input's onKeyDown, and after a light dismiss
    // the popover machinery restores the always-open surface on its own.
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-label="Search documentation"
        className="mx-auto mt-[12vh] w-[min(38rem,calc(100vw-2rem))] rounded-2xl border border-zinc-950/10 bg-white p-0 text-zinc-950 shadow-2xl backdrop:bg-zinc-950/40 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:backdrop:bg-black/60"
      >
        <Combobox
          autoHighlight
          filter={fuzzyMatch}
          inputValue={query}
          onChange={goto}
          onInputChange={setQuery}
          value=""
          open={open}
          onOpenChange={keepResultsOpen}
        >
          <div className="flex items-center gap-2 pr-2">
            <ComboboxInput
              aria-label="Search docs"
              className="min-w-0 flex-1 rounded-2xl bg-transparent px-5 py-4 text-base text-zinc-950 outline-none placeholder:text-zinc-400 sm:text-sm dark:text-white dark:placeholder:text-zinc-500"
              placeholder="Search components and guides…"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  // The Combobox's own Escape handling only asks the popover
                  // to close, which an always-open panel ignores; close the
                  // whole dialog in one press instead.
                  event.preventDefault();
                  onOpenChange(false);
                }
              }}
            />
            <Button
              aria-label="Close search"
              onClick={() => onOpenChange(false)}
              className="min-h-11 min-w-11 shrink-0 rounded-lg px-2 text-sm text-zinc-600 outline-teal-600 focus-visible:outline-2 dark:text-zinc-400 dark:outline-teal-400"
            >
              Close
            </Button>
          </div>
          {/* Outside the popover, so the status is in the page before its message. */}
          <ComboboxEmpty className="sr-only">
            {results.length === 0 ? `No results for “${query}”` : null}
          </ComboboxEmpty>
          <ComboboxPopover
            aria-label="Search results"
            className="max-h-[min(20rem,45dvh)] w-[min(38rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-zinc-950/10 bg-white p-2 shadow-2xl dark:border-white/10 dark:bg-zinc-900"
            offset={8}
            placement="bottom start"
          >
            {entries.map((entry) => (
              <ComboboxOption
                className="group flex cursor-default items-center justify-between gap-4 rounded-lg px-3 py-2 text-base/7 text-zinc-700 select-none data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-teal-100 data-active:text-teal-950 sm:text-sm/6 dark:text-zinc-300 dark:data-active:bg-teal-950 dark:data-active:text-teal-50"
                key={entry.route}
                textValue={entry.title}
                value={entry.route}
              >
                <span className="truncate">{entry.title}</span>
                <span className="flex shrink-0 items-center gap-2 text-sm/6 text-zinc-500 group-data-active:text-teal-800 sm:text-xs/6 dark:text-zinc-400 dark:group-data-active:text-teal-200">
                  <span className="max-sm:hidden">{entry.group}</span>
                  <span
                    aria-hidden="true"
                    className="hidden font-mono text-teal-700 group-data-active:inline dark:text-teal-300"
                  >
                    ↵
                  </span>
                </span>
              </ComboboxOption>
            ))}
            {results.length === 0 && (
              <div
                aria-hidden="true"
                className="px-3 py-2 text-base/7 text-zinc-500 sm:text-sm/6 dark:text-zinc-400"
              >
                No results for “{query}”
              </div>
            )}
          </ComboboxPopover>
        </Combobox>
      </DialogContent>
    </Dialog>
  );
}
