import { cp, copyFile, rm } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The docs package exposes its built site; ship it in dist/docs so `npx @erikt/ui docs` can serve it
const __dirname = dirname(fileURLToPath(import.meta.url));
const docsSrc = dirname(fileURLToPath(import.meta.resolve("@erikt/ui-docs/dist/index.html")));
const docsDest = resolve(__dirname, "dist/docs");

await rm(docsDest, { recursive: true, force: true });
await cp(docsSrc, docsDest, {
  recursive: true,
  filter: (src) => ![".server", ".DS_Store"].includes(basename(src)),
});
console.log("  dist/docs written");

// The docs build adds labels, descriptions and API tables to the manifest the CSS build wrote
await copyFile(resolve(docsDest, "manifest.json"), resolve(__dirname, "dist/manifest.json"));
console.log("  dist/manifest.json updated from the docs");

// The skill ships with the version it describes
const skillSrc = resolve(__dirname, "../skill");
const skillDest = resolve(__dirname, "dist/skill");
await rm(skillDest, { recursive: true, force: true });
await cp(skillSrc, skillDest, { recursive: true, filter: (src) => !["evals", ".DS_Store"].includes(basename(src)) });
console.log("  dist/skill written");
