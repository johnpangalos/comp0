"use client";

import {
  Button,
  CodeEditor,
  Description,
  Label,
  TextField,
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipTrigger,
} from "@comp0/react";
import { Fragment, memo, useEffect, useRef, useState } from "react";

const initialCode = `type User = { name: string };
type GreetingOptions = { excited: boolean };

const defaultOptions: GreetingOptions = { excited: true };

export function greet(user: User, options = defaultOptions) {
  const punctuation = options.excited ? "!" : ".";
  const message = \`Hello, \${user.name}\${punctuation}\`;
  console.log(mesage);
  return message;
}

export function greetAll(users: User[]) {
  return users.map((user) => greet(user));
}

const exampleUsers: User[] = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }];
greetAll(exampleUsers);`;

const tokenPattern = /(\/\/.*|`[^`]*`|"[^"]*"|\b[A-Za-z_$][\w$]*\b|\b\d+\b)/g;
const keywords = new Set(["const", "export", "function", "return", "string", "type"]);
const symbolDetails = [
  { name: "User", detail: "type User = { name: string }" },
  { name: "message", detail: "const message: string" },
];

type Diagnostic = {
  severity: "error" | "warning";
  start: number;
  length: number;
  line: number;
  message: string;
};

type SymbolHover = {
  detail: string;
  height: number;
  keyboard: boolean;
  left: number;
  start: number;
  top: number;
  width: number;
};

function tokenClass(text: string) {
  if (text === "mesage")
    return "text-zinc-100 underline decoration-red-400 decoration-wavy underline-offset-4";
  if (text === "console")
    return "text-blue-300 underline decoration-amber-400 decoration-wavy underline-offset-4";
  if (["greet", "log"].includes(text)) return "text-blue-300";
  if (text === "message")
    return "text-zinc-100 underline decoration-sky-400 decoration-dashed underline-offset-4";
  if (text === "User")
    return "text-sky-300 underline decoration-sky-400 decoration-dashed underline-offset-4";
  if (/^\d+$/.test(text)) return "text-amber-300";
  if (text.startsWith("//")) return "text-zinc-400 italic";
  if (text.startsWith("`") || text.startsWith('"')) return "text-emerald-300";
  if (keywords.has(text)) return "text-fuchsia-300";
  return "text-zinc-100";
}

export function Example() {
  return <DiagnosticsEditor />;
}

// Keep the token spans and their refs stable on unrelated parent updates
// when this example is copied into an uncompiled app (PERFORMANCE.md).
const DiagnosticsEditor = memo(function DiagnosticsEditor() {
  const [source, setSource] = useState(initialCode);
  const [symbolHover, setSymbolHover] = useState<SymbolHover | null>(null);
  const [hoverAnnouncement, setHoverAnnouncement] = useState("");
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLPreElement>(null);
  const syntaxRef = useRef<HTMLPreElement>(null);
  const symbolElementsRef = useRef(new Map<number, HTMLSpanElement>());
  const hoverTimerRef = useRef<number | undefined>(undefined);
  const pendingSymbolStartRef = useRef<number | null>(null);

  useEffect(() => () => window.clearTimeout(hoverTimerRef.current), []);

  const diagnostics: Diagnostic[] = [];
  const errorStart = source.indexOf("mesage");
  if (errorStart >= 0) {
    diagnostics.push({
      severity: "error",
      start: errorStart,
      length: "mesage".length,
      line: source.slice(0, errorStart).split("\n").length,
      message: "Cannot find name 'mesage'. Did you mean 'message'?",
    });
  }
  const warningStart = source.indexOf("console.log");
  if (warningStart >= 0) {
    diagnostics.push({
      severity: "warning",
      start: warningStart,
      length: "console".length,
      line: source.slice(0, warningStart).split("\n").length,
      message: "Unexpected console statement.",
    });
  }
  let diagnosticSummary = "No problems found";
  if (diagnostics.length > 0) {
    const noun = diagnostics.length === 1 ? "problem" : "problems";
    diagnosticSummary = `${diagnostics.length} ${noun}`;
  }

  let lineStart = 0;
  const lines: { text: string; start: number }[][] = [];
  for (const line of source.split("\n")) {
    let tokenStart = lineStart;
    const tokens = line
      .split(tokenPattern)
      .filter(Boolean)
      .map((text) => {
        const start = source.indexOf(text, tokenStart);
        tokenStart = start + text.length;
        return { text, start };
      });
    lineStart += line.length + 1;
    lines.push(tokens);
  }

  function closeSymbolHover() {
    window.clearTimeout(hoverTimerRef.current);
    pendingSymbolStartRef.current = null;
    setSymbolHover(null);
  }

  function openSymbolHover(start: number, keyboard: boolean) {
    const symbol = symbolDetails.find(({ name }) => source.startsWith(name, start));
    const symbolElement = symbolElementsRef.current.get(start);
    const editorContainer = editorContainerRef.current;
    if (!symbol || !symbolElement || !editorContainer) return false;

    const symbolRect = symbolElement.getBoundingClientRect();
    const containerRect = editorContainer.getBoundingClientRect();
    setSymbolHover({
      detail: symbol.detail,
      height: symbolRect.height,
      keyboard,
      left: symbolRect.left - containerRect.left,
      start,
      top: symbolRect.top - containerRect.top,
      width: symbolRect.width,
    });
    return true;
  }

  return (
    <TextField as="div" className="flex w-full max-w-2xl flex-col gap-2">
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
        TypeScript source
      </Label>
      <Description className="text-sm text-zinc-500 dark:text-zinc-400">
        Hover User or message for type information. At the caret, press Alt/Option+Up Arrow. Scroll
        the source, or choose a diagnostic or symbol below to move to it.
      </Description>
      <div
        ref={editorContainerRef}
        className="relative h-64 overflow-visible rounded-lg border border-zinc-950/10 bg-zinc-950 shadow-sm dark:border-zinc-500"
      >
        <pre
          ref={gutterRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-30 m-0 w-12 overflow-hidden border-r border-white/10 bg-zinc-950 py-4 pr-2 text-right font-mono text-sm/6 text-zinc-400"
        >
          <code>
            {lines.map((_, lineIndex) => (
              <span className="block min-h-6" key={lineIndex}>
                {lineIndex + 1}
              </span>
            ))}
          </code>
        </pre>
        <pre
          ref={syntaxRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 overflow-hidden py-4 pr-4 pl-16 font-mono text-sm/6 text-zinc-100 [tab-size:2]"
        >
          <code>
            {lines.map((tokens, lineIndex) => (
              <span className="block min-h-6" key={lineIndex}>
                {tokens.map((token) => {
                  const detail = symbolDetails.find((symbol) => symbol.name === token.text)?.detail;
                  return (
                    <span
                      ref={(element) => {
                        if (!detail) return;
                        if (element) symbolElementsRef.current.set(token.start, element);
                        else symbolElementsRef.current.delete(token.start);
                      }}
                      className={tokenClass(token.text)}
                      key={token.start}
                    >
                      {token.text}
                    </span>
                  );
                })}
              </span>
            ))}
          </code>
        </pre>
        <CodeEditor
          ref={editorRef}
          aria-label="TypeScript source"
          aria-describedby={symbolHover?.keyboard ? "code-editor-symbol-content" : undefined}
          className="relative z-10 h-64 w-full resize-none overflow-auto rounded-md border-0 bg-transparent py-4 pr-4 pl-16 font-mono text-sm/6 text-transparent caret-white outline-zinc-300 [tab-size:2] selection:bg-teal-400/40 selection:text-transparent focus-visible:outline-2 focus-visible:outline-offset-2"
          value={source}
          onChange={(event) => {
            closeSymbolHover();
            setSource(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            const showHover =
              event.altKey &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey &&
              event.key === "ArrowUp";
            if (!showHover) return;

            event.preventDefault();
            const caret = event.currentTarget.selectionStart;
            const token = lines
              .flat()
              .find(
                ({ start, text }) =>
                  symbolDetails.some(({ name }) => name === text) &&
                  start <= caret &&
                  caret <= start + text.length,
              );
            if (token && openSymbolHover(token.start, true)) {
              const symbol = symbolDetails.find(({ name }) => name === token.text);
              setHoverAnnouncement(symbol?.detail ?? "");
            } else {
              closeSymbolHover();
              setHoverAnnouncement("No symbol information is available at the caret.");
            }
          }}
          onPointerDown={closeSymbolHover}
          onPointerLeave={() => {
            window.clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = window.setTimeout(() => setSymbolHover(null), 150);
          }}
          onPointerMove={(event) => {
            let symbolStart: number | null = null;
            for (const [start, element] of symbolElementsRef.current) {
              const rect = element.getBoundingClientRect();
              if (
                rect.left <= event.clientX &&
                event.clientX <= rect.right &&
                rect.top <= event.clientY &&
                event.clientY <= rect.bottom
              ) {
                symbolStart = start;
                break;
              }
            }
            if (symbolStart === symbolHover?.start) {
              window.clearTimeout(hoverTimerRef.current);
              pendingSymbolStartRef.current = null;
              return;
            }
            if (symbolStart === pendingSymbolStartRef.current) {
              return;
            }

            window.clearTimeout(hoverTimerRef.current);
            pendingSymbolStartRef.current = symbolStart;
            if (symbolStart === null) {
              hoverTimerRef.current = window.setTimeout(() => setSymbolHover(null), 150);
              return;
            }
            setSymbolHover(null);
            hoverTimerRef.current = window.setTimeout(() => {
              pendingSymbolStartRef.current = null;
              openSymbolHover(symbolStart, false);
            }, 300);
          }}
          onScroll={(event) => {
            closeSymbolHover();
            if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
            if (syntaxRef.current) {
              syntaxRef.current.scrollLeft = event.currentTarget.scrollLeft;
              syntaxRef.current.scrollTop = event.currentTarget.scrollTop;
            }
          }}
        />
        <Tooltip
          id="code-editor-symbol"
          open={symbolHover !== null}
          onOpenChange={(open) => {
            if (!open) closeSymbolHover();
          }}
        >
          <TooltipTrigger as={Fragment}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute z-20"
              style={{
                height: symbolHover?.height,
                left: symbolHover?.left,
                top: symbolHover?.top,
                width: symbolHover?.width,
              }}
            />
          </TooltipTrigger>
          <TooltipContent
            as="span"
            placement="top"
            offset={6}
            onPointerEnter={() => window.clearTimeout(hoverTimerRef.current)}
            onPointerLeave={(event) => {
              event.preventDefault();
              window.clearTimeout(hoverTimerRef.current);
              hoverTimerRef.current = window.setTimeout(() => setSymbolHover(null), 150);
            }}
            className="pointer-events-auto w-max max-w-64 translate-y-0 overflow-visible rounded-lg border-0 bg-zinc-800 px-2 py-1 font-sans text-xs/5 text-zinc-100 opacity-100 shadow-lg transition-[opacity,translate] duration-100 starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none"
          >
            {symbolHover?.detail}
            <TooltipArrow
              as="span"
              className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-zinc-800"
            />
          </TooltipContent>
        </Tooltip>
      </div>
      <output className="sr-only" aria-live="polite">
        {hoverAnnouncement}
      </output>
      <div className="rounded-lg border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900">
        <p
          className="border-b border-zinc-950/10 px-3 py-2 text-sm font-medium text-zinc-700 dark:border-white/10 dark:text-zinc-300"
          aria-live="polite"
        >
          {diagnosticSummary}
        </p>
        {diagnostics.length > 0 && (
          <ul className="divide-y divide-zinc-950/10 dark:divide-white/10">
            {diagnostics.map((diagnostic) => (
              <li key={`${diagnostic.severity}-${diagnostic.start}`}>
                <Button
                  className="flex w-full select-none items-start gap-2 px-3 py-2 text-left text-sm outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:outline-zinc-300 dark:hover:bg-zinc-800"
                  onClick={() => {
                    editorRef.current?.focus();
                    editorRef.current?.setSelectionRange(
                      diagnostic.start,
                      diagnostic.start + diagnostic.length,
                    );
                  }}
                >
                  <span
                    className={
                      diagnostic.severity === "error"
                        ? "text-red-600 dark:text-red-400"
                        : "text-amber-600 dark:text-amber-400"
                    }
                    aria-hidden="true"
                  >
                    ●
                  </span>
                  <span className="min-w-0">
                    <span className="font-medium capitalize text-zinc-900 dark:text-zinc-100">
                      {diagnostic.severity} on line {diagnostic.line}
                    </span>
                    <span className="block text-zinc-600 dark:text-zinc-400">
                      {diagnostic.message}
                    </span>
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-zinc-950/10 px-3 py-2 dark:border-white/10">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Symbol information</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {symbolDetails.map((symbol) => (
              <Button
                className="select-none rounded-md px-2 py-1 text-left text-sm outline-zinc-500 hover:bg-zinc-100 focus-visible:outline-2 dark:outline-zinc-300 dark:hover:bg-zinc-800"
                key={symbol.name}
                onClick={() => {
                  const start = source.indexOf(symbol.name);
                  if (start < 0) return;
                  editorRef.current?.focus();
                  editorRef.current?.setSelectionRange(start, start + symbol.name.length);
                }}
              >
                <code className="text-sky-700 dark:text-sky-300">{symbol.name}</code>
                <span className="text-zinc-600 dark:text-zinc-400"> {symbol.detail}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </TextField>
  );
});
