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

// Native Node follows every re-export in a barrel package, even for one import.
// Bundle the compiled modules once for the "node" export condition while keeping
// process.env.NODE_ENV dynamic for development warnings. Browser bundlers still
// receive the individual unbundled ESM modules for tree-shaking.
const nodeBundleConfigs = {
  "@comp0/core": {
    entry: { node: path.join(outputDirectory, "index.js") },
    external: [/^react(?:-dom)?(\/|$)/],
  },
  "@comp0/react": {
    entry: { node: path.join(outputDirectory, "index.js") },
    external: [/^react(?:-dom)?(\/|$)/, "@comp0/core"],
  },
  "@comp0/genui": {
    entry: {
      node: path.join(outputDirectory, "index.js"),
      "rsc/node": path.join(outputDirectory, "rsc/index.js"),
      "rsc/client.node": path.join(outputDirectory, "rsc/client.js"),
      "composition/node": path.join(outputDirectory, "composition/index.js"),
      "mcp/node": path.join(outputDirectory, "mcp/index.js"),
    },
    external: [/^react(?:-dom)?(\/|$)/, "@comp0/core", "@comp0/react"],
  },
};

const nodeConfig = nodeBundleConfigs[packageName];
if (nodeConfig) {
  const { build } = await import("vite");
  await build({
    configFile: false,
    publicDir: false,
    // Keep the server entry pointing to the client entry. Otherwise the two
    // can share an implementation chunk that has lost its "use client" marker.
    plugins: [
      {
        name: "rsc-client-boundary",
        enforce: "pre",
        resolveId(id, importer) {
          if (packageName !== "@comp0/genui" || id !== "./client.js" || !importer) return;
          if (path.dirname(importer) !== path.join(outputDirectory, "rsc")) return;
          return { id: "./client.node.mjs", external: true };
        },
      },
    ],
    logLevel: "warn",
    build: {
      emptyOutDir: false,
      minify: false,
      lib: {
        entry: nodeConfig.entry,
        formats: ["es"],
        fileName: (_format, entryName) => `${entryName}.mjs`,
      },
      rolldownOptions: {
        external: nodeConfig.external,
        output: {
          chunkFileNames: "node-chunks/[name]-[hash].mjs",
          keepNames: true,
          minify: true,
        },
      },
    },
  });
}
