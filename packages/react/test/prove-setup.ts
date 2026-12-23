import { appendFileSync } from "node:fs";
import { virtual } from "@guidepup/virtual-screen-reader";

// Loaded by vitest.prove.config.ts only. Breaks one thing on purpose, so that
// scripts/prove-accessibility.mjs can tell a test that listens from one that does not.
const mode = process.env.PROVE;

if (mode === "mute") {
  Object.assign(virtual, {
    itemText: async () => "",
    itemTextLog: async () => [],
    lastSpokenPhrase: async () => "",
    spokenPhraseLog: async () => [],
  });
}

if (mode === "no-aria") {
  const semantic = /^(aria-|role$)/;
  const original = Element.prototype.setAttribute;
  let reported = false;
  Element.prototype.setAttribute = function setAttribute(name: string, value: string) {
    if (!semantic.test(name)) return original.call(this, name, value);
    const log = process.env.PROVE_LOG;
    // Only components set these through React; which file they came from is all that is needed.
    if (log && !reported) {
      reported = true;
      appendFileSync(log, `${expect.getState().testPath}\n`);
    }
  };
}
