// Decides whether component families are checked for accessibility, and whether those checks can
// fail: node scripts/prove-accessibility.mjs <family>...
//
// Per family it wants, and says exactly what is missing:
// - packages/react/src/<family>/<family>.screen-reader.test.tsx, which renders every component the
//   family exports (or says `// not spoken: Name: reason`) and asserts on what the virtual screen
//   reader says. Every test has to fail with the reader muted, and at least one has to fail with
//   the family's ARIA attributes removed (unless it sets none).
// - accessibility/<family>.json: a verdict for each criterion that applies to the family.
//   { "2.5.7": { "verdict": "holds", "test": "<file>: <full test name>" } }
//   verdicts: holds, fixed (both name a passing test), not-applicable (a "reason"), open (a
//   "reason": a real problem that is not fixed).
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { applies, criteria } from "./accessibility-criteria.mjs";

const root = join(import.meta.dirname, "..");
const families = process.argv.slice(2);
const problems = [];
const source = (family) => join(root, "packages/react/src", family);
const suiteOf = (family) => `packages/react/src/${family}/${family}.screen-reader.test.tsx`;

if (families.length === 0) problems.push("name at least one family");

function exported(family) {
  const index = readFileSync(join(source(family), "index.ts"), "utf8");
  const names = [...index.matchAll(/export\s*\{([^}]*)\}/g)]
    .flatMap((match) => match[1].split(","))
    .map((name) =>
      name
        .trim()
        .split(/\s+as\s+/)
        .at(-1),
    )
    .filter((name) => /^[A-Z][a-z]\w*$/.test(name));
  for (const [, file] of index.matchAll(/export\s*\*\s*from\s*"\.\/([\w-]+)\.js"/g)) {
    const path = [`${file}.tsx`, `${file}.ts`]
      .map((name) => join(source(family), name))
      .find(existsSync);
    const found = readFileSync(path, "utf8").matchAll(
      /export\s+(?:function|const)\s+([A-Z][a-z]\w*)/g,
    );
    names.push(...[...found].map((match) => match[1]));
  }
  return [...new Set(names)];
}

const suites = [];
for (const family of families) {
  if (!existsSync(join(source(family), "index.ts"))) {
    problems.push(`${family}: no such family`);
    continue;
  }
  const suite = suiteOf(family);
  if (!existsSync(join(root, suite))) {
    problems.push(`${family}: ${suite} is missing`);
    continue;
  }
  suites.push(suite);
  const text = readFileSync(join(root, suite), "utf8");
  if (/\b(?:it|test|describe)\.(?:skip|todo|fails|only)\b/.test(text)) {
    problems.push(`${family}: its suite skips a test or expects one to fail`);
  }
  const excused = new Set(
    [...text.matchAll(/^\/\/ not spoken: (\w+): .{15,}$/gm)].map((match) => match[1]),
  );
  const missing = exported(family).filter(
    (name) => !excused.has(name) && !new RegExp(`<${name}[\\s>/]`).test(text),
  );
  if (missing.length > 0) problems.push(`${family}: its suite never renders ${missing.join(", ")}`);
}

function vitest(files, config, env = {}) {
  const folder = mkdtempSync(join(tmpdir(), "prove-"));
  const output = join(folder, "result.json");
  const log = join(folder, "aria.log");
  const args = [
    "exec",
    "vitest",
    "run",
    "-c",
    config,
    "--reporter=json",
    `--outputFile=${output}`,
    ...files,
  ];
  return new Promise((resolve) => {
    execFile(
      "pnpm",
      args,
      { cwd: root, env: { ...process.env, ...env, PROVE_LOG: log }, maxBuffer: 1 << 28 },
      (_, stdout, stderr) => {
        let result = { testResults: [] };
        try {
          result = JSON.parse(readFileSync(output, "utf8"));
        } catch {
          problems.push(
            `vitest gave no result: ${(stderr || stdout).trim().split("\n").slice(-5).join(" ")}`,
          );
        }
        const touched = existsSync(log) ? readFileSync(log, "utf8") : "";
        rmSync(folder, { recursive: true, force: true });
        const tests = result.testResults.flatMap((file) =>
          (file.assertionResults.length > 0
            ? file.assertionResults
            : [{ fullName: "the file", status: "failed", failureMessages: [file.message] }]
          ).map((test) => ({
            file: relative(root, file.name),
            name: test.fullName.trim(),
            passed: test.status === "passed",
            skipped: test.status !== "passed" && test.status !== "failed",
            why: (test.failureMessages?.[0] ?? "").split("\n").slice(0, 4).join(" ").slice(0, 400),
          })),
        );
        resolve({ tests, touched });
      },
    );
  });
}

// Everything a verdict can point at: the families' own tests and the shared ones they name.
const verdicts = new Map();
for (const family of families) {
  const file = join(root, "accessibility", `${family}.json`);
  if (!existsSync(file)) {
    problems.push(
      `${family}: accessibility/${family}.json is missing (${applies(family).join(", ") || "it can be {}"})`,
    );
    continue;
  }
  try {
    verdicts.set(family, JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    problems.push(`${family}: accessibility/${family}.json: ${error.message}`);
  }
}
const named = [...verdicts.values()]
  .flatMap((entry) => Object.values(entry))
  .flatMap(({ test }) => (typeof test === "string" ? [test.split(": ")[0]] : []));
const own = families.flatMap((family) =>
  (existsSync(source(family)) ? readdirSync(source(family)) : [])
    .filter((name) => /\.wcag(\.browser)?\.test\.tsx$/.test(name))
    .map((name) => `packages/react/src/${family}/${name}`),
);
const files = [...new Set([...suites, ...own, ...named])].filter((file) =>
  existsSync(join(root, file)),
);

const run = { tests: [] };
if (files.length > 0) Object.assign(run, await vitest(files, "vitest.config.ts"));
for (const test of run.tests) {
  if (!test.passed && !test.skipped)
    problems.push(`${test.file}: "${test.name}" fails: ${test.why}`);
}

for (const [family, entry] of verdicts) {
  const where = `accessibility/${family}.json`;
  for (const id of applies(family)) {
    if (!entry[id]) problems.push(`${where}: no verdict on ${id} (${criteria[id]})`);
  }
  for (const [id, value] of Object.entries(entry)) {
    const { verdict, test, reason } = value;
    if (!criteria[id])
      problems.push(`${where}: ${id} is not one of ${Object.keys(criteria).join(", ")}`);
    if (verdict === "holds" || verdict === "fixed") {
      const found = run.tests.find((one) => `${one.file}: ${one.name}` === test);
      if (!found?.passed) problems.push(`${where}: ${id} names no passing test: ${test}`);
    } else if (verdict === "not-applicable" || verdict === "open") {
      if (typeof reason !== "string" || reason.length < 25)
        problems.push(`${where}: ${id} needs a reason`);
    } else {
      problems.push(`${where}: ${id} has the verdict ${verdict}`);
    }
  }
}

// Break it on purpose: only worth the time once the suites pass.
if (suites.length > 0 && !problems.some((problem) => problem.includes("fails:"))) {
  const [mute, bare] = await Promise.all([
    vitest(suites, "vitest.prove.config.ts", { PROVE: "mute" }),
    vitest(suites, "vitest.prove.config.ts", { PROVE: "no-aria" }),
  ]);
  for (const test of mute.tests) {
    if (test.passed)
      problems.push(
        `${test.file}: "${test.name}" passes with the reader muted, so it asserts nothing about speech`,
      );
  }
  for (const suite of suites) {
    const mine = bare.tests.filter((test) => test.file === suite);
    if (bare.touched.includes(suite) && mine.every((test) => test.passed)) {
      problems.push(
        `${suite}: passes with every ARIA attribute removed, so it misses what the family adds`,
      );
    }
  }
}

for (const problem of new Set(problems)) console.log(`NOT YET ${problem}`);
if (problems.length > 0) process.exit(1);
const open = [...verdicts].flatMap(([family, entry]) =>
  Object.entries(entry)
    .filter(([, { verdict }]) => verdict === "open")
    .map(([id]) => `${family} ${id}`),
);
console.log(
  `${families.length} families hold: ${run.tests.length} tests${open.length > 0 ? `; still open: ${open.join(", ")}` : ""}`,
);
