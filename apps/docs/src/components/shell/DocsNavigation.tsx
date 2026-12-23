"use client";

import { NavLink } from "react-router";
import type { DocsNavigationData } from "./types.js";

export type DocsNavigationProps = {
  className?: string | undefined;
  navigation: DocsNavigationData;
  onNavigate?: (() => void) | undefined;
};

function navLinkClass({ isActive }: { isActive: boolean }) {
  return [
    "flex min-w-0 items-center rounded-lg px-3 py-2 text-base/6 select-none outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:focus-visible:outline-teal-400",
    isActive
      ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
      : "text-zinc-950 hover:bg-zinc-950/10 dark:text-white dark:hover:bg-white/10",
  ]
    .filter(Boolean)
    .join(" ");
}

export function DocsNavigation({ className, navigation, onNavigate }: DocsNavigationProps) {
  return (
    <nav aria-label="Documentation" className={className}>
      <div>
        <p className="px-3 font-display text-2xl/none font-bold text-zinc-950 dark:text-white">
          Start here
        </p>
        <ul className="mt-2 grid gap-0.5" role="list">
          <li>
            <NavLink className={navLinkClass} end onClick={onNavigate} to="/">
              Welcome
            </NavLink>
          </li>
          {navigation.lessons.map((lesson) => (
            <li key={lesson.slug}>
              <NavLink className={navLinkClass} onClick={onNavigate} to={`/learn/${lesson.slug}`}>
                {lesson.title}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">
        <p className="px-3 font-display text-2xl/none font-bold text-zinc-950 dark:text-white">
          GenUI
        </p>
        <ul className="mt-2 grid gap-0.5" role="list">
          {navigation.genui.map((page) => (
            <li key={page.slug}>
              <NavLink className={navLinkClass} onClick={onNavigate} to={`/genui/${page.slug}`}>
                {page.title}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">
        <p className="px-3 font-display text-2xl/none font-bold text-zinc-950 dark:text-white">
          Components
        </p>
        <ul className="mt-2 grid gap-0.5" role="list">
          <li>
            <NavLink className={navLinkClass} end onClick={onNavigate} to="/components">
              Overview
            </NavLink>
          </li>
        </ul>
        <div className="mt-5 grid gap-6">
          {navigation.componentGroups.map((group) => (
            <section key={group.id}>
              <h2 className="px-3 text-base/7 font-semibold text-zinc-950 dark:text-white">
                {group.title}
              </h2>
              <ul className="mt-1 grid gap-0.5" role="list">
                {group.components.map((component) => (
                  <li key={component.slug}>
                    <NavLink
                      className={navLinkClass}
                      onClick={onNavigate}
                      to={`/components/${component.slug}`}
                    >
                      {component.title}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </nav>
  );
}
