import { Link } from "react-router";
import { PartsDrawing } from "../../components/drawing/index.js";
import { LiveExample } from "../../components/teaching/index.js";
import { componentBySlug, components } from "../../content/index.js";

export type HomeHeroProps = {
  className?: string | undefined;
};

export function HomeHero({ className }: HomeHeroProps) {
  const select = componentBySlug.get("select");
  return (
    <section className={className}>
      <h1 className="font-display text-[clamp(4.125rem,14vw,11rem)]/[0.84] font-bold tracking-tight text-balance text-zinc-950 dark:text-white">
        See how it fits together.
      </h1>
      <div className="mt-8 flex flex-wrap items-start justify-between gap-x-14 gap-y-6 sm:mt-10">
        <p className="max-w-[48ch] flex-[1_1_20rem] text-xl/7 text-pretty text-zinc-950 dark:text-white">
          comp0 is a box of working React parts: hinges, switches and keyboard controls that behave
          correctly before you paint them.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            className="rounded-lg bg-zinc-950 px-6 py-3 text-lg/7 font-semibold text-white outline-none hover:bg-zinc-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 dark:focus-visible:outline-white"
            to="/learn/installation"
          >
            Start building
          </Link>
          <Link
            className="rounded-lg py-3 text-lg/7 font-medium text-zinc-950 underline underline-offset-4 outline-none hover:decoration-3 focus-visible:outline-3 focus-visible:outline-zinc-950 dark:text-white dark:focus-visible:outline-white"
            to="/components"
          >
            All {components.length} parts
          </Link>
        </div>
      </div>
      {select && (
        <div className="mt-10 sm:mt-12">
          <h2 className="sr-only">Select, taken apart</h2>
          <PartsDrawing doc={select}>
            <LiveExample slug="select" />
          </PartsDrawing>
        </div>
      )}
    </section>
  );
}
