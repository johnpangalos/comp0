import { useEffect, useRef } from "react";

/** The search fields needed to match a collection item by typed text. */
export type TypeaheadItem = {
  key: string;
  textValue: string;
  disabled?: boolean | undefined;
};

/** Finds the next enabled item whose text begins with the search string. */
export function findTypeaheadMatch(
  items: readonly TypeaheadItem[],
  search: string,
  currentKey?: string,
) {
  const length = items.length;
  if (!search || length === 0) return undefined;

  let startIndex = 0;
  if (currentKey !== undefined) {
    for (let i = 0; i < length; i += 1) {
      const item = items[i]!;
      if (!item.disabled && item.key === currentKey) {
        startIndex = (i + 1) % length;
        break;
      }
    }
  }

  const normalizedSearch = search.toLocaleLowerCase();
  const firstCode = normalizedSearch.charCodeAt(0);
  // Skip locale lowercasing when both leading characters are ASCII letters other
  // than Turkish dotted/dotless i, which is the only ASCII locale folding exception.
  const asciiFast = firstCode < 128 && firstCode !== 105;

  for (let offset = 0; offset < length; offset += 1) {
    const item = items[(startIndex + offset) % length]!;
    if (item.disabled || !item.textValue) continue;
    if (asciiFast) {
      const code = item.textValue.charCodeAt(0);
      if (code < 128 && code !== 73) {
        const lower = code >= 65 && code <= 90 ? code + 32 : code;
        if (lower !== firstCode) continue;
      }
    }
    if (item.textValue.toLocaleLowerCase().startsWith(normalizedSearch)) return item.key;
  }
  return undefined;
}

/**
 * Returns an accumulator for typeahead searches: each printable key extends
 * the search string until the timeout elapses, so typing "co" matches
 * "Copy" instead of jumping between "c" and "o" items.
 */
export function useTypeaheadSearch(timeout = 700) {
  const bufferRef = useRef("");
  const timeoutRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  return (key: string) => {
    window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      bufferRef.current = "";
    }, timeout);
    bufferRef.current += key;
    return bufferRef.current;
  };
}
