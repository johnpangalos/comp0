"use client";

import { MagnifyingGlassIcon } from "@heroicons/react/16/solid";
import { Link as RouterLink, NavLink } from "react-router";
import { Button, Link } from "@comp0/react";
import { MobileNavigation } from "./MobileNavigation.js";
import type { DocsNavigationData } from "./types.js";

export type DocsHeaderProps = {
  className?: string | undefined;
  navigation: DocsNavigationData;
  onOpenSearch?: (() => void) | undefined;
};

function headerLinkClass({ isActive }: { isActive: boolean }) {
  return [
    "rounded-lg px-3 py-2 text-lg/7 font-medium text-zinc-950 underline decoration-1 underline-offset-4 outline-none hover:decoration-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-white dark:focus-visible:outline-teal-400",
    isActive ? "decoration-3" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function DocsHeader({ className, navigation, onOpenSearch }: DocsHeaderProps) {
  return (
    <header className={`sticky top-0 z-40 bg-zinc-100 dark:bg-zinc-950 ${className ?? ""}`}>
      <div className="mx-auto flex h-16 max-w-360 items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center">
          <Link
            aria-label="comp0 homepage"
            as={RouterLink}
            className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-md text-2xl/none font-semibold text-zinc-950 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 dark:text-white dark:focus-visible:outline-teal-400"
            to="/"
          >
            <svg
              aria-hidden="true"
              className="size-8 shrink-0"
              fill="none"
              strokeLinecap="round"
              strokeWidth="8"
              viewBox="0 0 64 64"
            >
              <path d="M46.1 17.9a19.9 19.9 0 1 0 0 28.2" stroke="currentColor" />
              <path className="stroke-teal-400" d="M46.1 17.9a19.9 19.9 0 0 1 0 28.2M8 56 56 8" />
            </svg>
            comp0
          </Link>
        </div>
        <nav aria-label="Primary" className="flex items-center gap-1 max-lg:hidden">
          <NavLink className={headerLinkClass} to="/learn/installation">
            Learn
          </NavLink>
          <NavLink className={headerLinkClass} to="/components">
            Components
          </NavLink>
          <NavLink className={headerLinkClass} to="/genui/overview">
            GenUI
          </NavLink>
        </nav>
        <div className="flex flex-1 items-center justify-end gap-2">
          <Button
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border-2 border-zinc-950 px-3 py-1.5 text-base/6 font-medium text-zinc-950 outline-none hover:bg-zinc-950/5 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-white dark:text-white dark:hover:bg-white/10 dark:focus-visible:outline-teal-400"
            onClick={onOpenSearch}
          >
            <MagnifyingGlassIcon aria-hidden="true" className="size-4 shrink-0" />
            <span className="max-sm:sr-only">Search docs</span>
            <kbd
              aria-hidden="true"
              className="rounded border border-zinc-950/10 bg-zinc-950/5 px-1.5 font-sans text-xs/5 text-zinc-500 max-sm:hidden dark:border-white/10 dark:bg-white/5 dark:text-zinc-400"
            >
              ⌘K
            </kbd>
          </Button>
          <MobileNavigation className="lg:hidden" navigation={navigation} />
        </div>
      </div>
    </header>
  );
}
