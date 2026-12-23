import { Link } from "react-router";

export function OpenTheBox() {
  return (
    <section className="bg-zinc-950 text-white dark:border-t-2 dark:border-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-14 gap-y-7 px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
        <h2 className="font-display text-5xl/[0.92] font-bold sm:text-7xl/[0.92]">Open the box</h2>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3.5">
          <code className="font-mono text-base/7">pnpm add @comp0/react</code>
          <Link
            className="rounded-lg bg-teal-400 px-6 py-3 text-lg/7 font-semibold text-zinc-950 outline-none hover:bg-teal-300 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
            to="/learn/installation"
          >
            Start building
          </Link>
        </div>
      </div>
    </section>
  );
}
