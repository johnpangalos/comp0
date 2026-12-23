"use client";

import { useSyncExternalStore } from "react";

const sections = [
  ["anatomy", "Anatomy"],
  ["example", "Example"],
  ["build", "Step by step"],
  ["keyboard", "Keyboard"],
  ["contract", "Forms and accessibility"],
  ["api", "API reference"],
] as const;

// The page mounts two outlines (the compact one and the sidebar), so the current section is one
// shared store fed by IntersectionObservers, started with the first outline and stopped with the
// last. A section is current once its top has passed a line at the middle of the viewport, or
// below the spot where a fragment link lands it (the section's scroll-margin plus the root's
// scroll-padding, and some slack because Firefox lands targets about 56px lower than that) on
// short viewports. The observed region
// reaches far above the viewport, so every passed section counts and the last passed section
// wins. At the bottom of a scrolled page the last section wins even when it is too short to
// pass the line.
const listeners = new Set<() => void>();
let current: string | undefined;
let stopObserving: (() => void) | undefined;

function setCurrent(next: string | undefined) {
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

function startObserving() {
  const targets = sections.flatMap(([id]) => document.getElementById(id) ?? []);
  const passed = new Set<Element>();
  let atEnd = false;
  let landing = 0;
  let fragment = targets.find((target) => `#${target.id}` === window.location.hash);
  let furthest = 0;

  function stopFollowingFragment() {
    fragment = undefined;
    window.removeEventListener("scroll", update);
  }

  function update() {
    // Smooth navigation and late layout can expose other headings on the way
    // to the fragment. Keep its selection until the reader scrolls past it, or
    // back up. A short last section may never reach its landing.
    if (fragment) {
      const top = fragment.getBoundingClientRect().top;
      furthest = Math.max(furthest, window.scrollY);
      const scrolledUp = window.scrollY < furthest - 1;
      if (top < 0 || (scrolledUp && top > landing)) {
        stopFollowingFragment();
      } else {
        setCurrent(fragment.id);
        return;
      }
    }
    let next = targets[0]?.id;
    for (const target of targets) if (passed.has(target)) next = target.id;
    if (atEnd && window.scrollY > 0) next = targets.at(-1)?.id;
    setCurrent(next);
  }

  // The line mixes a percentage of the viewport with a measured offset, so it is a pixel margin
  // measured again when the viewport resizes.
  let lineObserver: IntersectionObserver | undefined;
  function observeLine() {
    lineObserver?.disconnect();
    passed.clear();
    const margin = Number.parseFloat(getComputedStyle(targets[0] ?? document.body).scrollMarginTop);
    const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    landing = (margin || 0) + (padding || 0) + 72;
    const line = Math.max(landing, window.innerHeight / 2);
    lineObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) passed.add(entry.target);
          else passed.delete(entry.target);
        }
        update();
      },
      { rootMargin: `100000px 0px -${Math.max(0, window.innerHeight - line)}px 0px` },
    );
    for (const target of targets) lineObserver.observe(target);
  }

  const end = document.createElement("div");
  end.style.height = "1px";
  end.setAttribute("aria-hidden", "true");
  document.body.append(end);
  const endObserver = new IntersectionObserver((entries) => {
    atEnd = entries.at(-1)?.isIntersecting ?? false;
    update();
  });
  endObserver.observe(end);

  observeLine();
  if (fragment) {
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("hashchange", stopFollowingFragment);
  }
  window.addEventListener("resize", observeLine);
  return () => {
    stopFollowingFragment();
    window.removeEventListener("hashchange", stopFollowingFragment);
    window.removeEventListener("resize", observeLine);
    lineObserver?.disconnect();
    endObserver.disconnect();
    end.remove();
    current = undefined;
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  stopObserving ??= startObserving();
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    stopObserving?.();
    stopObserving = undefined;
  };
}

function readCurrent() {
  return current;
}

export type ComponentOutlineProps = {
  title: string;
  className?: string | undefined;
  compact?: boolean | undefined;
};

export function ComponentOutline({ title, className, compact = false }: ComponentOutlineProps) {
  const active = useSyncExternalStore(subscribe, readCurrent, () => undefined);

  const links = (
    <ol className="component-outline-links grid gap-1" role="list">
      {sections.map(([id, label]) => (
        <li key={id}>
          <a
            className="flex min-w-0 rounded-md px-2 py-1.5 text-base/7 text-zinc-500 outline-none hover:bg-zinc-950/5 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:text-sm/6 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white dark:focus-visible:outline-teal-400"
            href={`#${id}`}
            aria-current={active === id ? "location" : undefined}
          >
            {label}
          </a>
        </li>
      ))}
    </ol>
  );

  if (compact) {
    return (
      <details className={`border-y-2 border-zinc-950 dark:border-white ${className ?? ""}`}>
        <summary className="cursor-pointer py-3 text-lg/7 font-semibold text-zinc-950 outline-none focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-white dark:focus-visible:outline-teal-400">
          On this page
        </summary>
        <div className="pb-3">{links}</div>
      </details>
    );
  }

  return (
    <nav aria-label={`On this ${title} page`} className={className}>
      <p className="text-sm/6 font-semibold text-zinc-950 dark:text-white">On this page</p>
      <div className="mt-3 border-l border-zinc-950/10 pl-3 dark:border-white/10">{links}</div>
    </nav>
  );
}
