import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { applyEdit, diffEdits, editedText, placeEdits } from "./edit-review-model.js";

const applyAll = (text: string, edits: ReturnType<typeof diffEdits>) =>
  editedText(text, placeEdits(text, edits).spans);

describe("diffEdits", () => {
  it("joins neighbouring words into one change and keeps distant ones apart", () => {
    const edits = diffEdits("We left at six in the rain.", "We sailed off at six in the fog.");
    expect(edits.map((edit) => [edit.anchor.exact, edit.replacement])).toEqual([
      ["left", "sailed off"],
      ["rain", "fog"],
    ]);
  });

  it("returns nothing for equal texts", () => {
    expect(diffEdits("Same.", "Same.")).toEqual([]);
  });

  it("handles insertions and deletions at both ends and in empty texts", () => {
    for (const [before, after] of [
      ["", "New text"],
      ["Old text", ""],
      ["b", "a b"],
      ["a b", "a"],
    ] as const) {
      expect(applyAll(before, diffEdits(before, after))).toBe(after);
    }
  });

  const texts = fc
    .array(fc.constantFrom("a", "b", "cat", "the", " ", " ", ".", "\n", "é", "👋"), {
      maxLength: 30,
    })
    .map((words) => words.join(""));

  it("turns any text into any other when every edit is applied", () => {
    fc.assert(
      fc.property(texts, texts, (before, after) => {
        expect(applyAll(before, diffEdits(before, after))).toBe(after);
      }),
    );
  });

  it("reaches the same text when edits are accepted one by one in any order", () => {
    fc.assert(
      fc.property(texts, texts, fc.array(fc.nat(), { maxLength: 30 }), (before, after, picks) => {
        let text = before;
        let edits: ReturnType<typeof applyEdit>["edits"] = diffEdits(before, after);
        for (let turn = 0; edits.length > 0; turn += 1) {
          const pick = edits[(picks[turn] ?? 0) % edits.length]!;
          const count = edits.length;
          ({ text, edits } = applyEdit(text, edits, pick.value));
          expect(edits.length).toBe(count - 1);
        }
        expect(text).toBe(after);
      }),
    );
  });
});

describe("placing edits", () => {
  const edit = (value: string, exact: string, replacement: string, prefix = "", suffix = "") => ({
    value,
    replacement,
    anchor: { start: -1, end: -1, exact, prefix, suffix },
  });

  it("finds moved text by its neighbours and refuses an uncertain place", () => {
    const text = "Intro. The cat sat. A cat ran.";
    expect(placeEdits(text, [edit("a", "cat", "dog", "A ")]).spans[0]?.start).toBe(22);
    expect(placeEdits(text, [edit("a", "cat", "dog")]).spans).toEqual([]);
    // The quoted words exist once, but next to nothing the edit knew about.
    expect(placeEdits(text, [edit("a", "ran", "slept", "dog ", " far")]).spans).toEqual([]);
  });

  it("hides an edit that overlaps an earlier one and settles it when the first is accepted", () => {
    const text = "one two three";
    const edits = [edit("late", "two three", "2 3"), edit("early", "one two", "1 2")];
    const { spans, covered } = placeEdits(text, edits);
    expect(spans.map((span) => span.edit.value)).toEqual(["early"]);
    expect(covered.map((span) => span.edit.value)).toEqual(["late"]);
    expect(applyEdit(text, edits, "early")).toEqual({ text: "1 2 three", edits: [] });
    expect(applyEdit(text, edits, "late")).toEqual({ text, edits });
  });
});
