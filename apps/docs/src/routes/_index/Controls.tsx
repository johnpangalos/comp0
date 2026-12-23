export type ControlsProps = {
  className?: string | undefined;
};

const keys = [
  { key: "Tab", action: "Move into the component" },
  { key: "Arrows", action: "Move between choices" },
  { key: "Enter", action: "Choose or activate" },
  { key: "Escape", action: "Close and go back" },
];

export function Controls({ className }: ControlsProps) {
  return (
    <section
      className={`grid items-center gap-x-16 gap-y-8 lg:grid-cols-[3fr_4fr] ${className ?? ""}`}
    >
      <div>
        <h2 className="font-display text-5xl/[0.92] font-bold text-balance text-zinc-950 sm:text-7xl/[0.92] dark:text-white">
          Controls included
        </h2>
        <p className="mt-5 max-w-[44ch] text-lg/7 text-pretty text-zinc-950 dark:text-white">
          Each reference page lists the exact keys that work and what every one of them does.
        </p>
      </div>
      <dl className="grid gap-3.5">
        {keys.map((item) => (
          <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-5" key={item.key}>
            <dt>
              <kbd className="block rounded-xl border-2 border-b-[7px] border-zinc-950 bg-white py-2 text-center font-sans text-xl/7 font-semibold text-zinc-950 dark:border-white dark:bg-zinc-800 dark:text-white">
                {item.key}
              </kbd>
            </dt>
            <dd className="text-xl/6 text-zinc-950 dark:text-white">{item.action}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
