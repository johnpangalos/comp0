import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { chromium } from "playwright";

const surfDir = process.env.GOOSE_SURF_DIR ?? resolve(import.meta.dirname, "../../../goose-surf");
const binary = resolve(surfDir, "out/ks-serve");

export function selectBrowser(base, browser) {
  if (!["http:", "https:"].includes(base.protocol))
    throw new Error("Use an HTTP or HTTPS docs URL.");
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(base.hostname);
  if (!browser) {
    if (local && existsSync(binary)) return "surf";
    return "chromium";
  }
  if (browser === "chromium") return browser;
  if (browser !== "surf") throw new Error("Choose --browser surf or --browser chromium.");
  if (!local) throw new Error("Use Surf only with trusted local docs.");
  if (!existsSync(binary))
    throw new Error(`Missing ${binary}. Build Goose Surf or set GOOSE_SURF_DIR.`);
  return browser;
}

export async function launch(browser) {
  if (browser === "chromium") return chromium.launch();

  const host = spawn(binary, ["--port", "0"], {
    cwd: surfDir,
    stdio: ["ignore", "pipe", "inherit"],
  });
  const lines = createInterface({ input: host.stdout });
  host.once("error", () => lines.close());
  const timeout = setTimeout(() => lines.close(), 10000);
  function stop() {
    host.kill();
    process.off("exit", stop);
  }
  process.once("exit", stop);
  try {
    const { value } = await lines[Symbol.asyncIterator]().next();
    const endpoint = value?.match(/ws:\/\/\S+/)?.[0];
    if (!endpoint)
      throw new Error(`Could not start ${binary}. Run ./tools/check-runtime in ${surfDir}.`);
    const surf = await chromium.connectOverCDP(endpoint);
    surf.once("disconnected", stop);
    return surf;
  } catch (error) {
    stop();
    throw error;
  } finally {
    clearTimeout(timeout);
    lines.close();
  }
}
