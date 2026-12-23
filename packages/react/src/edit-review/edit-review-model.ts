import type { TextReviewAnchor } from "../text-review/text-review-shared.js";

export type EditReviewEdit = {
  /** Identifier shared with the matching EditReviewItem. */
  value: string;
  /** The text to replace. `exact` is empty for a pure insertion. */
  anchor: TextReviewAnchor;
  /** The new text. Empty for a pure deletion. */
  replacement: string;
};

export type EditSpan = { edit: EditReviewEdit; start: number; end: number };

const contextLength = 32;

function anchorAt(text: string, start: number, end: number): TextReviewAnchor {
  return {
    start,
    end,
    exact: text.slice(start, end),
    prefix: text.slice(Math.max(0, start - contextLength), start),
    suffix: text.slice(end, end + contextLength),
  };
}

/**
 * Where an edit's text is now, or null when that is not certain. Editing the wrong
 * place is worse than not editing, so a quote found elsewhere needs a matching
 * neighbour on one side at least, and two equally good places count as none.
 */
function locate(text: string, { start, end, exact, prefix, suffix }: TextReviewAnchor) {
  if (
    start >= 0 &&
    end <= text.length &&
    text.slice(start, end) === exact &&
    text.endsWith(prefix, start) &&
    text.startsWith(suffix, end)
  ) {
    return start;
  }
  const bare = prefix === "" && suffix === "";
  // An insertion has no text of its own, so only both neighbours together identify it.
  if (exact === "") {
    if (bare) return null;
    const pair = prefix + suffix;
    const at = text.indexOf(pair);
    if (at < 0 || text.indexOf(pair, at + 1) >= 0) return null;
    return at + prefix.length;
  }

  let best: number | null = null;
  let bestScore = bare ? -1 : 0;
  for (let at = text.indexOf(exact); at >= 0; at = text.indexOf(exact, at + 1)) {
    const before = text.endsWith(prefix, at) ? prefix.length : 0;
    const after = text.startsWith(suffix, at + exact.length) ? suffix.length : 0;
    const score = before + after;
    if (score > bestScore) {
      best = at;
      bestScore = score;
    } else if (score === bestScore) {
      best = null;
    }
  }
  return best;
}

/**
 * Finds every edit in `text`. `spans` holds the ones that can be shown and applied, in
 * text order and never overlapping: of two that touch the same text, the earlier one
 * in the text wins. `covered` holds the ones it hides.
 */
export function placeEdits(text: string, edits: readonly EditReviewEdit[]) {
  const found: EditSpan[] = [];
  for (const edit of edits) {
    const start = locate(text, edit.anchor);
    if (start !== null) found.push({ edit, start, end: start + edit.anchor.exact.length });
  }
  found.sort((a, b) => a.start - b.start || a.end - b.end);

  const spans: EditSpan[] = [];
  const covered: EditSpan[] = [];
  let reached = 0;
  for (const span of found) {
    if (span.start < reached) {
      covered.push(span);
      continue;
    }
    spans.push(span);
    reached = span.end;
  }
  return { spans, covered };
}

/** The text with every placeable edit applied. */
export function editedText(text: string, spans: readonly EditSpan[]) {
  let result = "";
  let from = 0;
  for (const { edit, start, end } of spans) {
    result += text.slice(from, start) + edit.replacement;
    from = end;
  }
  return result + text.slice(from);
}

/**
 * Applies one edit. Returns the new text and the edits that are left, re-anchored so
 * they keep pointing at the same words. Edits that touched the text it replaced are
 * dropped, since accepting one version of a phrase settles the others. Returns the
 * input unchanged when the edit cannot be placed.
 */
export function applyEdit(
  text: string,
  edits: readonly EditReviewEdit[],
  value: string,
): { text: string; edits: readonly EditReviewEdit[] } {
  const { spans, covered } = placeEdits(text, edits);
  const target = spans.find((span) => span.edit.value === value);
  if (!target) return { text, edits };

  const { replacement } = target.edit;
  const next = text.slice(0, target.start) + replacement + text.slice(target.end);
  const shift = replacement.length - (target.end - target.start);
  const placed = new Map([...spans, ...covered].map((span) => [span.edit.value, span]));
  const order = spans.indexOf(target);
  const following = new Set(spans.slice(order + 1).map((span) => span.edit.value));

  const left: EditReviewEdit[] = [];
  for (const edit of edits) {
    if (edit.value === value) continue;
    const span = placed.get(edit.value);
    if (!span) {
      left.push(edit);
      continue;
    }
    if (span.start < target.end && target.start < span.end) continue;
    const after =
      span.start >= target.end && (span.end > target.start || following.has(edit.value));
    const offset = after ? shift : 0;
    left.push({ ...edit, anchor: anchorAt(next, span.start + offset, span.end + offset) });
  }
  return { text: next, edits: left };
}

const word = /\s+|[\p{L}\p{M}\p{N}_]+(?:['’-][\p{L}\p{M}\p{N}_]+)*|[^\s\p{L}\p{M}\p{N}_]/gu;

/** Past this many differing words the texts are called different as a whole. */
const maxDistance = 1000;

type Hunk = { start: number; end: number; from: number; to: number };

/** Myers' greedy diff over tokens; hunks are token ranges in `a` and `b`. */
function diffTokens(a: readonly string[], b: readonly string[]): Hunk[] {
  const max = Math.min(a.length + b.length, maxDistance);
  const reach = new Map<number, number>([[1, 0]]);
  const trace: Map<number, number>[] = [];
  let distance = -1;
  for (let d = 0; d <= max && distance < 0; d += 1) {
    trace.push(new Map(reach));
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && (reach.get(k - 1) ?? -1) < (reach.get(k + 1) ?? -1));
      let x = down ? (reach.get(k + 1) ?? 0) : (reach.get(k - 1) ?? 0) + 1;
      while (x < a.length && x - k < b.length && a[x] === b[x - k]) x += 1;
      reach.set(k, x);
      if (x >= a.length && x - k >= b.length) {
        distance = d;
        break;
      }
    }
  }
  if (distance < 0) return [{ start: 0, end: a.length, from: 0, to: b.length }];

  const hunks: Hunk[] = [];
  let x = a.length;
  let y = b.length;
  for (let d = distance; d > 0; d -= 1) {
    const before = trace[d]!;
    const k = x - y;
    const down = k === -d || (k !== d && (before.get(k - 1) ?? -1) < (before.get(k + 1) ?? -1));
    const fromK = down ? k + 1 : k - 1;
    const fromX = before.get(fromK) ?? 0;
    const fromY = fromX - fromK;
    const toX = down ? fromX : fromX + 1;
    const toY = down ? fromY + 1 : fromY;
    const last = hunks[0];
    if (last && last.start === toX && last.from === toY) {
      last.start = fromX;
      last.from = fromY;
    } else {
      hunks.unshift({ start: fromX, end: toX, from: fromY, to: toY });
    }
    x = fromX;
    y = fromY;
  }
  return hunks;
}

/**
 * Compares two versions of a text word by word and returns the edits that turn
 * `before` into `after`, for a model that answers with a rewritten text. Changes
 * separated only by a space are joined, so a rewritten phrase is one decision.
 */
export function diffEdits(before: string, after: string): EditReviewEdit[] {
  const a = before.match(word) ?? [];
  const b = after.match(word) ?? [];
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head += 1;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  ) {
    tail += 1;
  }

  const joined: Hunk[] = [];
  for (const hunk of diffTokens(a.slice(head, a.length - tail), b.slice(head, b.length - tail))) {
    const last = joined.at(-1);
    const gap = last ? a.slice(head + last.end, head + hunk.start).join("") : "x";
    if (last && gap.trim() === "") {
      last.end = hunk.end;
      last.to = hunk.to;
    } else {
      joined.push({ ...hunk });
    }
  }

  // Joining can take in words both sides share, such as the space after a phrase.
  for (const hunk of joined) {
    const same = (i: number, j: number) => a[head + i] === b[head + j];
    while (hunk.end > hunk.start && hunk.to > hunk.from && same(hunk.start, hunk.from)) {
      hunk.start += 1;
      hunk.from += 1;
    }
    while (hunk.end > hunk.start && hunk.to > hunk.from && same(hunk.end - 1, hunk.to - 1)) {
      hunk.end -= 1;
      hunk.to -= 1;
    }
  }

  const offsets = [0];
  for (const token of a) offsets.push(offsets.at(-1)! + token.length);
  return joined
    .filter((hunk) => hunk.end > hunk.start || hunk.to > hunk.from)
    .map((hunk, index) => ({
      value: `edit-${index + 1}`,
      anchor: anchorAt(before, offsets[head + hunk.start]!, offsets[head + hunk.end]!),
      replacement: b.slice(head + hunk.from, head + hunk.to).join(""),
    }));
}
