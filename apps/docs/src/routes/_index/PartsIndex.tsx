import { Link } from "react-router";
import { componentGroups } from "../../content/index.js";

export type PartsIndexProps = {
  className?: string | undefined;
};

export function PartsIndex({ className }: PartsIndexProps) {
  return (
    <section className={className}>
      <h2 className="font-display text-5xl/[0.92] font-bold text-zinc-950 sm:text-7xl/[0.92] dark:text-white">
        Parts index
      </h2>
      <div className="mt-8 border-b-2 border-zinc-950 dark:border-white">
        {componentGroups.map((group) => (
          <details
            className="docs-disclosure border-t-2 border-zinc-950 dark:border-white"
            key={group.id}
            open={group.id === "pickers"}
          >
            <summary className="cursor-pointer py-3.5 text-xl/7 font-semibold text-zinc-950 outline-none focus-visible:outline-3 focus-visible:outline-zinc-950 dark:text-white dark:focus-visible:outline-white">
              {group.title} <span className="font-normal">({group.components.length})</span>
            </summary>
            <ul className="columns-[11rem] gap-6 pb-5" role="list">
              {group.components.map((component) => (
                <li className="break-inside-avoid" key={component.slug}>
                  <Link
                    className="block rounded-lg py-2 text-lg/7 text-zinc-950 underline-offset-4 outline-none hover:underline focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-zinc-950 dark:text-white dark:focus-visible:outline-white"
                    to={`/components/${component.slug}`}
                  >
                    {component.title}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}
