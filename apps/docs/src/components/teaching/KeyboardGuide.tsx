import type { KeyboardAction, KeyboardToken } from "../../content/types.js";
import { cn } from "./cn.js";

const keyLabels: Record<KeyboardToken, { visual: string; spoken: string }> = {
  "+": { visual: "+", spoken: "Plus" },
  "-": { visual: "−", spoken: "Minus" },
  Alt: { visual: "Alt", spoken: "Alt or Option" },
  ArrowDown: { visual: "↓", spoken: "Arrow down" },
  ArrowLeft: { visual: "←", spoken: "Arrow left" },
  ArrowRight: { visual: "→", spoken: "Arrow right" },
  ArrowUp: { visual: "↑", spoken: "Arrow up" },
  Backspace: { visual: "⌫", spoken: "Backspace" },
  ContextMenu: { visual: "☰", spoken: "Context menu key" },
  Ctrl: { visual: "Ctrl", spoken: "Control" },
  Delete: { visual: "Del", spoken: "Delete" },
  End: { visual: "End", spoken: "End" },
  Enter: { visual: "↵", spoken: "Enter" },
  Escape: { visual: "Esc", spoken: "Escape" },
  F6: { visual: "F6", spoken: "F6" },
  F10: { visual: "F10", spoken: "F10" },
  Home: { visual: "Home", spoken: "Home" },
  PageDown: { visual: "PgDn", spoken: "Page down" },
  PageUp: { visual: "PgUp", spoken: "Page up" },
  Shift: { visual: "⇧", spoken: "Shift" },
  Space: { visual: "Space", spoken: "Space" },
  Tab: { visual: "⇥", spoken: "Tab" },
};

type KeycapProps = {
  token: KeyboardToken;
  className?: string | undefined;
};

function Keycap({ token, className }: KeycapProps) {
  const key = keyLabels[token];
  return (
    <kbd
      className={cn(
        `
          inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg
          border-2 border-b-[6px] border-zinc-950 bg-white px-2.5 text-lg/6
          font-semibold text-zinc-950
          dark:border-white dark:bg-zinc-800 dark:text-white
        `,
        className,
      )}
      aria-label={key.spoken}
    >
      {key.visual}
    </kbd>
  );
}

type KeyboardGuideProps = {
  actions: KeyboardAction[];
  className?: string | undefined;
};

export function KeyboardGuide({ actions, className }: KeyboardGuideProps) {
  return (
    <dl className={cn("grid", className)}>
      {actions.map((item) => (
        <div
          key={`${item.keys.join("-")}-${item.action}`}
          className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(11rem,auto)_1fr] sm:items-center"
        >
          <dt className="flex flex-wrap gap-1.5">
            {item.keys.map((token) => (
              <Keycap key={token} token={token} />
            ))}
          </dt>
          <dd className="text-lg/7 text-zinc-950 dark:text-white">
            {item.action}
            {item.scope && (
              <span className="text-zinc-500 dark:text-zinc-400"> · {item.scope}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
