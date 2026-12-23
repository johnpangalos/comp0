"use client";

import { Link } from "@comp0/react";
import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/16/solid";
import { Link as RouterLink } from "react-router";
import { cn } from "./cn.js";

type LessonLink = { title: string; to: string };

type LessonPagerProps = {
  previous?: LessonLink | undefined;
  next?: LessonLink | undefined;
  className?: string | undefined;
};

export function LessonPager({ previous, next, className }: LessonPagerProps) {
  return (
    <nav
      className={cn(
        `
          grid gap-2.5 pt-6
          sm:grid-cols-2
        `,
        className,
      )}
      aria-label="Lesson navigation"
    >
      {previous && (
        <Link
          as={RouterLink}
          to={previous.to}
          className="group rounded-xl bg-white p-4 text-left outline-none data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-teal-600 dark:bg-zinc-900 dark:data-focus-visible:outline-teal-400"
        >
          <span className="flex items-center gap-2 text-base text-zinc-500 sm:text-sm dark:text-zinc-400">
            <ArrowLeftIcon className="size-5 shrink-0 sm:size-4" aria-hidden="true" />
            Previous
          </span>
          <span className="mt-1 block text-lg/7 font-semibold text-zinc-950 underline-offset-4 group-data-hovered:underline dark:text-white">
            {previous.title}
          </span>
        </Link>
      )}
      {next && (
        <Link
          as={RouterLink}
          to={next.to}
          className="group rounded-xl bg-white p-4 text-right outline-none data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-teal-600 sm:col-start-2 dark:bg-zinc-900 dark:data-focus-visible:outline-teal-400"
        >
          <span className="flex items-center justify-end gap-2 text-base text-zinc-500 sm:text-sm dark:text-zinc-400">
            Next
            <ArrowRightIcon className="size-5 shrink-0 sm:size-4" aria-hidden="true" />
          </span>
          <span className="mt-1 block text-lg/7 font-semibold text-zinc-950 underline-offset-4 group-data-hovered:underline dark:text-white">
            {next.title}
          </span>
        </Link>
      )}
    </nav>
  );
}
