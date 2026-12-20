import { expect, it } from "vitest";
import { createTextAnchor, textareaSourceOffset, textRangeResolver } from "./text-review-range.js";

it("maps a textarea selection after mixed newline sequences into source offsets", () => {
  const text = "Alpha\r\nBeta\rGamma\r\nDelta";
  const start = textareaSourceOffset(text, 17);
  const end = textareaSourceOffset(text, 22);
  expect(createTextAnchor(text, start, end)).toEqual({
    start: 19,
    end: 24,
    exact: "Delta",
    prefix: "Alpha\r\nBeta\rGamma\r\n",
    suffix: "",
  });
});

it("resolves repeated shifted quotes across nodes and keeps ties and partial matches distinct", () => {
  const outer = " ".repeat(32);
  const phrase = (letter: string) => letter.repeat(32) + "word" + outer;
  const content = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = "rd";
  content.append("header" + phrase("a") + phrase("a") + "b".repeat(32) + "wo", strong, outer);
  const resolve = textRangeResolver(content, content.textContent);
  const anchor = (letter: string) => createTextAnchor(phrase(letter), 32, 36)!;
  expect(resolve(anchor("a"))).toBeNull();
  const range = resolve(anchor("b"))!;
  expect(range.toString()).toBe("word");
  expect(range.endContainer).toBe(strong.firstChild);
  expect(range.endOffset).toBe(2);
  expect(resolve(anchor("a"))).toBeNull();
  expect(resolve({ ...anchor("b"), suffix: "c".repeat(32) })?.toString()).toBe("word");
  expect(resolve({ ...anchor("a"), start: 38, end: 42 })?.startOffset).toBe(38);
});

it("does not mistake a truncated context index for a unique match", () => {
  const phrase = "a".repeat(32) + "x" + "b".repeat(32);
  const text = "!" + phrase + "x".repeat(17000) + phrase;
  const content = document.createElement("div");
  content.textContent = text;
  const resolve = textRangeResolver(content, text);
  const anchor = createTextAnchor(phrase, 32, 33)!;
  expect(resolve(anchor)).toBeNull();
  expect(resolve(anchor)).toBeNull();
});

it("scores one-sided matches at either boundary and rejects equal scores", () => {
  const a = "a".repeat(32),
    b = "b".repeat(32),
    c = "c".repeat(32);
  const text = "word" + a + b + "word" + b + c + "word";
  const content = document.createElement("div");
  content.textContent = text;
  const resolve = textRangeResolver(content, text);
  const at = (prefix: string, suffix: string) =>
    resolve({ prefix, suffix, start: -1, end: 3, exact: "word" })?.startOffset;
  expect(at(b, b)).toBe(68);
  expect(at(a, a)).toBe(0);
  expect(at(c, c)).toBe(136);
  expect(at(c, a)).toBeUndefined();
  expect(at(a, c)).toBeUndefined();
  expect(at(b, c)).toBe(68);
});

it("separates short imported contexts of different lengths for the same quote", () => {
  const content = document.createElement("div");
  content.textContent = "axwordyb cxwordyd ezwordwf";
  const resolve = textRangeResolver(content, content.textContent);
  const at = (prefix: string, suffix: string) =>
    resolve({ prefix, suffix, start: -1, end: 3, exact: "word" })?.startOffset;
  for (let pass = 0; pass < 3; pass++) {
    expect(at("x", "y")).toBeUndefined();
    expect(at("ax", "yb")).toBe(2);
    expect(at("z", "w")).toBe(20);
    expect(at("cx", "yd")).toBe(11);
    expect(at("ax", "yd")).toBeUndefined();
    expect(at("ax", "w")).toBe(2);
    expect(at("", "")).toBeUndefined();
  }
});
