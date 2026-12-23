// Capture docs from a running preview. See apps/docs/README.md.
import { mkdirSync, readdirSync } from "node:fs";
import { parseArgs } from "node:util";
import { preview } from "./lib/screenshot-preview.mjs";
import { launch, selectBrowser } from "./lib/screenshot.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    all: { type: "boolean" },
    base: { type: "string", default: process.env.DOCS_URL ?? "http://127.0.0.1:4173" },
    browser: { type: "string" },
    out: { type: "string", default: "screenshots" },
    selector: { type: "string" },
    width: { type: "string", default: "1200" },
  },
});
const routes = new Set(positionals.map((route) => route.replace(/^\//, "")));
if (values.all) {
  const entries = new URL("../apps/docs/src/content/components/", import.meta.url);
  for (const file of readdirSync(entries).sort()) {
    if (file.endsWith(".ts") && !file.includes(".test."))
      routes.add(`components/${file.slice(0, -3)}`);
  }
}
if (!routes.size) {
  console.error(
    "Usage: pnpm docs:screenshot [--browser surf|chromium] [--base URL] [--out DIR] [--width PX] [--selector CSS] --all|<route...>",
  );
  process.exit(1);
}

const base = new URL(values.base);
const engine = selectBrowser(base, values.browser);
const viewport = { width: Number(values.width), height: 1200 };
if (!Number.isInteger(viewport.width) || viewport.width <= 0)
  throw new Error("--width must be a positive integer.");
const errors = [];
mkdirSync(values.out, { recursive: true });
console.log(`Capturing ${routes.size} pages with ${engine}`);

// Like the WCAG sweep, wait for React to attach to each server-rendered example.
function ready() {
  const examples = document.querySelectorAll("section.docs-example");
  if (!examples.length || document.fonts.status !== "loaded") return false;
  for (const example of examples) {
    const child = example.firstElementChild;
    if (!child || example.querySelector(".docs-skeleton")) return false;
    if (example.textContent.includes("Loading example…")) return false;
    if (!Object.keys(child).some((key) => key.startsWith("__reactFiber$"))) return false;
    for (const audio of example.querySelectorAll("audio:not([preload=none])")) {
      if (!audio.readyState && !audio.error) return false;
    }
    for (const image of example.querySelectorAll("img[src]")) {
      if (image.loading === "lazy" || !image.getAttribute("src")) continue;
      if (!image.complete || !image.naturalWidth) return false;
    }
  }
  return true;
}

// Surf can reject blob-backed MP3s without logging a console error.
function unsupportedMedia() {
  return [...document.querySelectorAll("audio, video")].some((el) => el.error?.code === 4);
}

async function capture(page, route, browser) {
  const path = `${values.out}/${route.replaceAll("/", "-") || "home"}.png`;
  const component = /^components\/[^/?#]+\/?$/.test(route);
  let waitUntil = "networkidle";
  if (component) waitUntil = "load";
  const response = await page.goto(`${origin}/${route}`, { waitUntil });
  if (!response?.ok()) throw new Error(`HTTP ${response?.status()}`);
  if (component) {
    if (!(await page.evaluate(ready))) {
      await page.waitForFunction(ready, null, { polling: 50, timeout: 10000 });
    }
    // Allow the post-hydration layout of floating panels and images to settle.
    await page.waitForTimeout(120);
    if (browser === "surf" && (await page.evaluate(unsupportedMedia))) {
      if (!values.browser) {
        console.warn(`${route} has unsupported media in Surf. Retrying in Chromium.`);
        return runHost("chromium", [route], 1);
      }
      console.warn(`${route} has unsupported media in Surf.`);
    }
  }
  if (values.selector) {
    const target = page.locator(values.selector).first();
    await target.scrollIntoViewIfNeeded();
    await target.screenshot({ path });
  } else {
    await page.screenshot({ path, fullPage: true });
  }
  console.log(path);
}

async function runHost(name, queue, count) {
  const browser = await launch(name);
  async function worker() {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    page.on("pageerror", (e) => errors.push(`${page.url()} pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`${page.url()} console: ${m.text()}`);
    });
    for (const route of queue) {
      try {
        await capture(page, route, name);
      } catch (error) {
        throw new Error(`Could not capture /${route} with ${name}`, { cause: error });
      }
    }
  }
  try {
    await Promise.all(Array.from({ length: count }, worker));
  } finally {
    await browser.close();
  }
}

let origin = base.href.replace(/\/$/, "");
let cache;
if (values.all && engine === "surf" && base.protocol === "http:" && base.pathname === "/") {
  cache = await preview(base);
  origin = cache.origin;
}
const hosts = [];
try {
  // Three pages per host kept the full catalog fast without overwhelming the preview.
  const pages = Math.min(12, routes.size);
  const queue = routes.values();
  for (let i = 0; i < pages; i += 3) hosts.push(runHost(engine, queue, Math.min(3, pages - i)));
  await Promise.all(hosts);
} catch (error) {
  routes.clear();
  await Promise.allSettled(hosts);
  throw error;
} finally {
  cache?.close();
}
console.log(errors.length ? `ERRORS:\n${errors.join("\n")}` : "no console errors");
