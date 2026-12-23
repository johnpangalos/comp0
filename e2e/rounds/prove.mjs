// Decides whether a planner's folder holds real findings: node e2e/rounds/prove.mjs <folder>
// Every case has to pass on its own reference, twice, and each task has to be really wrong today.
// Finding fewer than TASKS problems is fine, none too, if looked.md says what was tried.
import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

const here = import.meta.dirname;
const root = join(here, "../..");
const folder = process.argv[2].replace(/\/$/, "");
const most = Number(process.env.TASKS ?? 6);
// WCAG 2.2, levels A and AA.
const CRITERIA = new Set(
  `1.1.1 1.2.1 1.2.2 1.2.3 1.2.4 1.2.5 1.3.1 1.3.2 1.3.3 1.3.4 1.3.5 1.4.1 1.4.2 1.4.3 1.4.4 1.4.5
   1.4.10 1.4.11 1.4.12 1.4.13 2.1.1 2.1.2 2.1.4 2.2.1 2.2.2 2.3.1 2.4.1 2.4.2 2.4.3 2.4.4 2.4.5
   2.4.6 2.4.7 2.4.11 2.5.1 2.5.2 2.5.3 2.5.4 2.5.7 2.5.8 3.1.1 3.1.2 3.2.1 3.2.2 3.2.3 3.2.4 3.2.6
   3.3.1 3.3.2 3.3.3 3.3.4 3.3.7 3.3.8 4.1.2 4.1.3`.split(/\s+/),
);
const bad = [];
const stop = () => {
  if (!bad.length) return;
  console.log([...new Set(bad)].map((line) => `NOT YET ${line}`).join("\n"));
  process.exit(1);
};

let tasks;
try {
  tasks = JSON.parse(readFileSync(join(folder, "tasks.json"), "utf8"));
} catch (error) {
  bad.push(`tasks.json: ${error.message}`);
}
if (tasks && !Array.isArray(tasks)) bad.push("tasks.json: not a list");
stop();
if (tasks.length > most) bad.push(`tasks.json: ${tasks.length} tasks, at most ${most}`);

const looked = existsSync(join(folder, "looked.md"))
  ? readFileSync(join(folder, "looked.md"), "utf8")
  : "";
const probes = looked.split("\n").filter((line) => /^- .*\b\d\.\d\.\d+\b/.test(line));
if (probes.length < 25)
  bad.push(
    `looked.md: ${probes.length} lines like "- /components/select, 2.1.1: opened it with ...: fine", at least 25`,
  );

const families = new Set(readdirSync(join(root, "packages/react/src")));
const ids = new Set();
for (const task of tasks) {
  const { id, title, goal, tests } = task;
  if (!/^[a-z][a-z0-9-]{2,40}$/.test(id ?? "")) bad.push(`${id}: an id is 3 to 41 of a-z, 0-9, -`);
  if (ids.has(id)) bad.push(`${id}: twice`);
  ids.add(id);
  if (typeof title !== "string" || title.length < 8 || title.length > 90 || title.includes("\n"))
    bad.push(`${id}: a title is one line of 8 to 90 characters`);
  if (typeof goal !== "string" || goal.length < 120 || goal.length > 1800)
    bad.push(`${id}: a goal has 120 to 1800 characters`);
  if (!Array.isArray(tests) || tests.length < 1 || tests.length > 6)
    bad.push(`${id}: tests names 1 to 6 component families`);
  for (const name of tests ?? [])
    if (!families.has(name)) bad.push(`${id}: packages/react/src has no family ${name}`);
}
const COUNTS = { visible: [1, 3], hidden: [2, 6] };
for (const [name, [least, limit]] of Object.entries(COUNTS)) {
  const file = join(folder, `${name}.mjs`);
  if (!existsSync(file)) {
    bad.push(`${name}.mjs: missing`);
    continue;
  }
  if (!/^(\s|\/\/.*\n)*export default \{[\s\S]*\};?\s*$/.test(readFileSync(file, "utf8"))) {
    bad.push(`${name}.mjs: only comments and one \`export default { ... };\``);
    continue;
  }
  let cases;
  try {
    cases = (await import(join(process.cwd(), file))).default;
  } catch (error) {
    bad.push(`${name}.mjs: ${error.message}`);
    continue;
  }
  for (const id of Object.keys(cases))
    if (!ids.has(id)) bad.push(`${name}.mjs: ${id} isn't in tasks.json`);
  for (const id of ids) {
    const mine = Object.entries(cases[id] ?? {});
    if (mine.length < least || mine.length > limit)
      bad.push(`${name}.mjs: ${id} has ${mine.length} cases, not ${least} to ${limit}`);
    for (const [what, one] of mine) {
      if (!CRITERIA.has(one.criterion))
        bad.push(
          `${name}.mjs: ${id}: ${what}: ${one.criterion} isn't a criterion of level A or AA`,
        );
      if (!/^\//.test(one.path ?? "")) bad.push(`${name}.mjs: ${id}: ${what}: no path`);
      if (!/<\w/.test(one.reference ?? "")) bad.push(`${name}.mjs: ${id}: ${what}: no reference`);
      if (typeof one.test !== "function") bad.push(`${name}.mjs: ${id}: ${what}: no test`);
    }
  }
}
stop();

const call = promisify(execFile);
async function run(name, ...more) {
  const file = join(folder, `${name}.mjs`);
  const options = { maxBuffer: 1 << 26 };
  const { stdout } = await call(
    process.execPath,
    [join(here, "run.mjs"), file, "--grade", ...more],
    options,
  ).catch((error) => error);
  const lines = new Map();
  for (const line of (stdout ?? "").split("\n")) {
    const match = /^(\S+) (\d+)\/(\d+)( .*)?$/.exec(line);
    if (match) lines.set(match[1], { good: +match[2], all: +match[3], said: match[4] ?? "" });
  }
  for (const id of ids)
    if (!lines.has(id))
      bad.push(`${name}.mjs: ${id} gave no result: ${(stdout ?? "").trim().slice(-600)}`);
  return lines;
}
for (const name of tasks.length ? Object.keys(COUNTS) : [])
  for (let time = 0; time < 2; time++)
    for (const [id, result] of await run(name, "--reference"))
      if (result.good < result.all)
        bad.push(`${name}.mjs: ${id} fails on its reference${result.said}`);
stop();
if (tasks.length) {
  const [now, hidden, again] = [await run("visible"), await run("hidden"), await run("visible")];
  for (const id of ids) {
    const [one, secret, two] = [now.get(id), hidden.get(id), again.get(id)];
    if (!one || !secret || !two) continue;
    console.log(`${id}: today ${one.good}/${one.all} visible, ${secret.good}/${secret.all} hidden`);
    console.log(`  ${one.said}\n  ${secret.said}`);
    if (one.good > 0)
      bad.push(`${id}: ${one.good} visible cases pass today: nothing is wrong there`);
    if (one.good !== two.good) bad.push(`${id}: its visible cases differ from run to run`);
    if (secret.good > secret.all / 2)
      bad.push(
        `${id}: ${secret.good} of its ${secret.all} hidden cases pass today, at most half may`,
      );
    for (const said of [one.said, secret.said])
      if (said.includes("broken case:"))
        bad.push(`${id}: a case has to fail through need() or same(), not by accident${said}`);
  }
}
stop();
console.log(`${folder}: ${ids.size} findings, ${probes.length} probes`);
