import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { transform } from "oxc-transform-react";

const packageDirectory = process.cwd();
const sourceDirectory = path.join(packageDirectory, "src");
const outputDirectory = path.join(packageDirectory, "dist");

async function sourceFiles(directory) {
  const files = [];

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await sourceFiles(file)));
      continue;
    }
    // Tests and `.ark.ts` sources (precompiled into the shipped modules) stay out of dist.
    if (!/\.[jt]sx?$/.test(entry.name) || /\.(?:test|ark)\.[jt]sx?$/.test(entry.name)) continue;
    files.push(file);
  }

  return files;
}

const files = await sourceFiles(sourceDirectory);
let compiledFiles = 0;

await Promise.all(
  files.map(async (file) => {
    const source = await readFile(file, "utf8");
    const result = await transform(file, source, {
      reactCompiler: { target: "19", panicThreshold: "none" },
      jsx: { runtime: "automatic", development: false },
    });

    if (result.fatal || !result.code) {
      const messages = result.errors.map((error) => error.codeframe ?? error.message).join("\n");
      throw new Error(`Failed to transform ${path.relative(packageDirectory, file)}\n${messages}`);
    }

    if (result.code.includes("react/compiler-runtime")) compiledFiles += 1;
    const relativePath = path.relative(sourceDirectory, file);
    const outputPath = path.join(outputDirectory, relativePath.replace(/\.[jt]sx?$/, ".js"));
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, result.code);
  }),
);

const packageName = JSON.parse(
  await readFile(path.join(packageDirectory, "package.json"), "utf8"),
).name;
console.log(`Built ${packageName}: ${files.length} files, ${compiledFiles} React-compiled.`);

// Native Node follows every re-export in the component library, even for one Button.
// Bundle the compiled modules once. Library mode keeps process.env.NODE_ENV dynamic
// for development warnings. Browser bundlers still get the individual modules.
if (packageName === "@comp0/react") {
  const { build } = await import("vite");
  await build({
    configFile: false,
    publicDir: false,
    build: {
      emptyOutDir: false,
      lib: {
        entry: path.join(outputDirectory, "index.js"),
        formats: ["es"],
        fileName: () => "node.mjs",
      },
      rolldownOptions: {
        external: [/^react(?:-dom)?(\/|$)/, "@comp0/core"],
        output: { keepNames: true },
      },
    },
  });
}
