import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** The opening tag that starts at `index`: its end is the first `>` outside braces. */
function openingTag(source: string, index: number) {
  let depth = 0;
  for (let end = index; end < source.length; end += 1) {
    const character = source[end];
    if (character === "{") depth += 1;
    if (character === "}") depth -= 1;
    if (character === ">" && depth === 0) return source.slice(index, end);
  }
  return source.slice(index);
}

it("gives every part a data-comp0 name", () => {
  const unnamed: string[] = [];
  const files = globSync("**/*.tsx", { cwd: import.meta.dirname }).filter(
    // The polymorphic helpers type `Part` and `Root` without rendering a part themselves.
    (file) => !file.includes(".test.") && file !== "internal/polymorphic.tsx",
  );
  for (const file of files) {
    const source = readFileSync(`${import.meta.dirname}/${file}`, "utf8");
    for (const { index } of source.matchAll(/<(?:Part\d*|Root)(?=\s)/g)) {
      if (!openingTag(source, index).includes("data-comp0=")) {
        unnamed.push(`${file}:${source.slice(0, index).split("\n").length}`);
      }
    }
  }
  expect(unnamed).toEqual([]);
});
