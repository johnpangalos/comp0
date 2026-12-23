import type { ComponentDoc, LearnDoc } from "../../content/types.js";
import { cn } from "./cn.js";

type PageIntroProps = {
  doc: Pick<ComponentDoc | LearnDoc, "title" | "summary">;
  eyebrow?: string | undefined;
  className?: string | undefined;
};

export function PageIntro({ doc, eyebrow, className }: PageIntroProps) {
  return (
    <header className={cn("max-w-3xl", className)}>
      {eyebrow && (
        <p className="text-lg/7 font-medium text-zinc-500 dark:text-zinc-400">{eyebrow}</p>
      )}
      <h1 className="mt-2 font-display text-6xl/[0.9] font-bold tracking-tight text-balance text-zinc-950 sm:text-7xl/[0.9] dark:text-white">
        {doc.title}
      </h1>
      <p className="mt-5 max-w-[48ch] text-xl/7 text-pretty text-zinc-950 dark:text-white">
        {doc.summary}
      </p>
    </header>
  );
}
