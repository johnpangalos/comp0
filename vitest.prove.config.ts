import { mergeConfig } from "vitest/config";
import base from "./vitest.config.js";

// The unit project with one thing broken on purpose; see scripts/prove-accessibility.mjs.
const config = mergeConfig(base, {});
for (const project of config.test?.projects ?? []) {
  if (typeof project !== "object" || !("test" in project) || project.test?.name !== "unit")
    continue;
  const setup = project.test.setupFiles ?? [];
  project.test.setupFiles = [setup, "./packages/react/test/prove-setup.ts"].flat();
}

export default config;
