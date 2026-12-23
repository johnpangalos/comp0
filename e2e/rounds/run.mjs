// Runs a round's cases on the built docs: e2e/rounds/<folder>/visible.mjs, or a file like it.
//   node e2e/rounds/run.mjs <file> [<task id>...] [--reference] [--grade]
// It prints one line per task, `<id> 5/6 | <case>: <what was wrong>`, and exits 1 if a case failed;
// with --grade it always exits 0. It builds the docs when a source is newer than the last build.
//
// A file is only comments and
//   export default { "<task id>": { "<what holds>": { criterion, path, reference, test, ... } } };
// criterion: the WCAG 2.2 A or AA criterion that fails, such as "2.1.1".
// path: the docs page, such as "/components/select".
// reference: HTML (a string, scripts allowed) that shows the same thing done right in the plainest
//   way: a native element, or the pattern of the ARIA Authoring Practices Guide. With --reference
//   the same test runs on it instead of on the docs, and has to pass.
// test: async ({ page, root, need, same, axe, contrast, reader }) => { ... }, with Playwright's API.
//   root is the live example on a component's page, `main` on other docs pages, and the body of the
//   reference. Something is only wrong when need() or same() says so: any other error, such as a
//   locator that finds nothing, means that the case itself is broken.
//     need(ok, "what is wrong")            same(got, want, "what")
//     await axe(["rule-id"], locator?)     the elements that fail these axe rules, as selectors
//     await contrast(locator, "color")     the ratio of a color property with what is behind it
//     const say = await reader(locator?)   Guidepup's virtual screen reader, in this page:
//       await say.log()                    every phrase so far
//       await say.last()                   the last phrase; focus and keys of `page` make it speak
//       await say.next()                   moves its cursor on, and returns the new phrase
//   Launch options of the page: scheme ("dark"), width, height, touch, media ("reduce").
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const root = join(import.meta.dirname, "../..");
const args = process.argv.slice(2);
const grade = args.includes("--grade");
const onReference = args.includes("--reference");
const [file, ...ids] = args.filter((arg) => !arg.startsWith("--"));
const all = (await import(pathToFileURL(resolve(file)).href)).default;
const names = ids.length ? ids.filter((id) => !grade || Object.hasOwn(all, id)) : Object.keys(all);
const unknown = names.filter((id) => !Object.hasOwn(all, id));
if (unknown.length) {
  console.log(`FAIL ${file} has no cases for ${unknown.join(", ")}`);
  process.exit(2);
}

function build() {
  const stamp = join(root, "node_modules/.cache/rounds-build");
  const list = execFileSync(
    "git",
    ["ls-files", "-co", "--exclude-standard", "packages", "apps", "pnpm-lock.yaml"],
    { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 },
  )
    .split("\n")
    .filter((name) => name && !/\.(test|bench|spec)\./.test(name) && existsSync(join(root, name)));
  const key = createHash("sha256").update(list.join("\n")).digest("hex");
  const built = existsSync(stamp) && existsSync(join(root, "apps/docs/build"));
  const at = built ? statSync(stamp).mtimeMs : 0;
  const fresh = built && readFileSync(stamp, "utf8") === key;
  if (fresh && list.every((name) => statSync(join(root, name)).mtimeMs < at)) return;
  // The stamp gets the time from before the build: a source saved during it counts as newer.
  const start = new Date();
  rmSync(stamp, { force: true });
  try {
    const options = { cwd: root, encoding: "utf8", stdio: "pipe", maxBuffer: 1 << 26 };
    execFileSync("pnpm", ["--filter", "@comp0/docs", "build"], options);
  } catch (error) {
    console.log(`FAIL docs-build\n${`${error.stdout}${error.stderr}`.slice(-3000)}`);
    process.exit(2);
  }
  mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
  writeFileSync(stamp, key);
  utimesSync(stamp, start, start);
}

const freePort = () =>
  new Promise((done) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

let server;
let base = process.env.DOCS_URL;
async function serve() {
  if (base) return;
  build();
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  const vite = ["exec", "vite", "preview", "--host", "127.0.0.1", "--port", port, "--strictPort"];
  server = spawn("pnpm", ["--filter", "@comp0/docs", ...vite.map(String)], {
    cwd: root,
    stdio: "ignore",
    detached: true,
  });
  for (const end = Date.now() + 60_000; Date.now() < end;) {
    const up = await fetch(`${base}/components/select`).then(
      (response) => response.ok,
      () => false,
    );
    if (up) return;
    await new Promise((done) => setTimeout(done, 200));
  }
  throw new Error("the docs preview never answered");
}
function stop() {
  if (!server) return;
  try {
    process.kill(-server.pid, "SIGKILL");
  } catch {
    // It ended by itself.
  }
}

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const readerSource = readFileSync(
  join(root, "node_modules/@guidepup/virtual-screen-reader/lib/esm/index.browser.js"),
  "utf8",
);

const need = (ok, what) => {
  if (!ok) throw new Error(`CHECK ${what}`);
};
const same = (got, want, what = "value") =>
  need(
    JSON.stringify(got) === JSON.stringify(want),
    `${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`,
  );

/** The contrast of a color property with what is painted behind the element. Runs in the page. */
function measure(element, property) {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const parse = (color) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    return [red, green, blue, alpha / 255];
  };
  const over = (top, below) =>
    [0, 1, 2].map((index) => top[index] * top[3] + below[index] * (1 - top[3]));
  const luminance = (color) => {
    const [red, green, blue] = color.map((value) => {
      const share = value / 255;
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  // Text and an outline drawn inside sit on the element's own background, the rest on what is around.
  const inside =
    ["color", "fill", "stroke"].includes(property) ||
    (property === "outline-color" && parseFloat(getComputedStyle(element).outlineOffset) < 0);
  const layers = [];
  for (let node = inside ? element : element.parentElement; node; node = node.parentElement) {
    const color = parse(getComputedStyle(node).backgroundColor);
    layers.push(color);
    if (color[3] === 1) break;
  }
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const canvasColor =
    dark && document.querySelector(".docs-example") ? [18, 18, 18] : [255, 255, 255];
  const below = layers.reverse().reduce((under, layer) => over(layer, under), canvasColor);
  const shown = luminance(over(parse(getComputedStyle(element).getPropertyValue(property)), below));
  const [light, darker] = [shown, luminance(below)].sort((one, two) => two - one);
  return (light + 0.05) / (darker + 0.05);
}

function tools(page, area) {
  return {
    page,
    root: area,
    need,
    same,
    axe: async (rules, scope = area) => {
      if (!(await page.evaluate(() => "axe" in window)))
        await page.evaluate((source) => new Function(source).call(window), axeSource);
      return scope.first().evaluate(async (element, values) => {
        const found = await window.axe.run(element, { runOnly: { type: "rule", values } });
        return found.violations.flatMap(({ nodes }) => nodes.map(({ target }) => target.join(" ")));
      }, rules);
    },
    contrast: (locator, property) => locator.first().evaluate(measure, property),
    reader: async (scope = area) => {
      await scope.first().evaluate(async (element, source) => {
        const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
        window.reader ??= (await import(url)).virtual;
        await window.reader.start({ container: element });
      }, readerSource);
      const settle = () =>
        page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 50))),
        );
      return {
        log: async () => (await settle(), page.evaluate(() => window.reader.spokenPhraseLog())),
        last: async () => (await settle(), page.evaluate(() => window.reader.lastSpokenPhrase())),
        next: () =>
          page.evaluate(async () => {
            await window.reader.next();
            return window.reader.lastSpokenPhrase();
          }),
      };
    },
  };
}

async function open(page, { path, reference }) {
  if (onReference) {
    const body = `<!doctype html><html lang="en"><title>Reference</title><body>${reference}</body>`;
    // A page of its own origin, so that scripts and storage work.
    await page.route("http://reference.test/", (route) =>
      route.fulfill({ contentType: "text/html", body }),
    );
    await page.goto("http://reference.test/");
    return page.locator("body");
  }
  const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  if (!response?.ok()) throw new Error(`${path} answers ${response?.status()}`);
  await page.addStyleTag({ content: "* { transition: none !important }" });
  if (!/^\/components\/[\w-]+$/.test(path)) return page.locator("main").first();
  const region = page.getByRole("region", { name: "Live example", exact: true });
  // Server HTML counts only once React owns it: its elements then carry React's fiber key.
  await page.waitForFunction(
    (element) =>
      !element.textContent.includes("Loading example…") &&
      [...element.children].some((child) =>
        Object.keys(child).some((key) => key.startsWith("__reactFiber$")),
      ),
    await region.elementHandle(),
    { timeout: 20_000 },
  );
  return region;
}

const limit = (work, ms) => {
  let timer;
  const late = new Promise((_, fail) => {
    timer = setTimeout(() => fail(new Error("timed out")), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
};

let browser;
async function once(one) {
  const context = await browser.newContext({
    colorScheme: one.scheme ?? "light",
    reducedMotion: one.media ?? "no-preference",
    viewport: { width: one.width ?? 1280, height: one.height ?? 900 },
    hasTouch: Boolean(one.touch),
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(8_000);
    const area = await limit(open(page, one), 45_000);
    await limit(one.test(tools(page, area)), 30_000);
  } catch (error) {
    const said = error.message.split("\n")[0].slice(0, 200);
    return said.startsWith("CHECK ") ? said.slice(6) : `broken case: ${said}`;
  } finally {
    await context.close().catch(() => {});
  }
  return "";
}

let failed = false;
try {
  if (!onReference) await serve();
  const executablePath = process.env.CHROMIUM;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
  const queue = names.flatMap((id) =>
    Object.entries(all[id]).map(([what, one]) => [id, what, one]),
  );
  const wrong = new Map(names.map((id) => [id, []]));
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [id, what, one] = next;
      const said = await once(one);
      if (said) wrong.get(id).push(`${what}: ${said}`);
    }
  };
  await Promise.all(Array.from({ length: 3 }, worker));
  for (const [id, list] of wrong) {
    const count = Object.keys(all[id]).length;
    if (list.length) failed = true;
    const said = list.length ? ` | ${list.join(" | ")}` : "";
    console.log(`${id} ${count - list.length}/${count}${said}`);
  }
} finally {
  await browser?.close().catch(() => {});
  stop();
}
process.exit(failed && !grade ? 1 : 0);
