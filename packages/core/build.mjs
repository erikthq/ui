import { createRequire } from "node:module";
import { watch, writeFile, copyFile, mkdir, readdir, readFile } from "node:fs/promises";
import { resolve, dirname, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";
import browserslist from "browserslist";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcFile = resolve(__dirname, "src/main.css");
const distDir = resolve(__dirname, "dist");
const dest = resolve(distDir, "ui.css");
const componentsSrc = resolve(__dirname, "src/components");
const componentsDist = resolve(distDir, "components");
const watchMode = process.argv.includes("--watch");

// Load lightningcss from Vite's own dependencies — no extra install needed
const req = createRequire(import.meta.resolve("vite"));
const { bundle: lcBundle, bundleAsync, transform: lcTransform, browserslistToTargets } = req("lightningcss");

const targets = browserslistToTargets(browserslist("chrome >= 123, firefox >= 120, safari >= 17.5"));

async function buildCss() {
  const { code, map } = lcBundle({
    filename: srcFile,
    minify: true,
    targets,
    sourceMap: true,
  });

  const { version, homepage } = JSON.parse(await readFile(resolve(__dirname, "package.json"), "utf8"));
  const banner = `/*! @erikt/ui v${version} | ${homepage} */\n`;

  const mapJson = JSON.parse(map.toString());
  mapJson.sources = mapJson.sources.map(s => relative(distDir, "/" + s));
  // The banner adds a line above the code, so the mappings start one line down
  mapJson.mappings = ";" + mapJson.mappings;

  await writeFile(dest, banner + code + "\n/*# sourceMappingURL=ui.css.map */");
  await writeFile(dest + ".map", JSON.stringify(mapJson));
  console.log("  dist/ui.css written");
}

// Bundles a virtual entry, so each file declares the same layers as ui.css
async function buildStandalone(name, source, dest) {
  const entry = resolve(__dirname, "src", name + ".entry.css");
  const { code } = await bundleAsync({
    filename: entry,
    minify: false,
    targets,
    resolver: {
      read: (path) => (path === entry ? `@layer ui-reset, ui;\n${source}` : readFile(path, "utf8")),
    },
  });

  await writeFile(dest, code);
}

// A component and the components it imports, imports first.
// Like the bundler, a file imported twice is kept at its last place only
async function withImports(file) {
  const css = await readFile(resolve(componentsSrc, file), "utf8");
  const files = [];
  for (const [, dep] of css.matchAll(/^@import "\.\/(.+?)";/gm)) files.push(...(await withImports(dep)));
  files.push(file);
  return files.filter((f, i) => files.lastIndexOf(f) === i);
}

// Each component on its own, with the components it imports.
// Every file is transformed apart and keeps its first line comment, so the output shows what came from where
async function buildComponent(file) {
  const parts = [];
  for (const f of await withImports(file)) {
    const css = await readFile(resolve(componentsSrc, f), "utf8");
    const comment = css.match(/^\/\*.*?\*\//)?.[0] ?? `/* ${basename(f, ".css")} */`;
    const body = css.replace(/^@import .+;\n?/gm, "");
    const { code } = lcTransform({ filename: f, code: Buffer.from(`@layer ui {\n${body}\n}`), minify: false, targets });
    parts.push(`${comment}\n${code}`);
  }

  await writeFile(resolve(componentsDist, file), `@layer ui-reset, ui;\n\n${parts.join("\n")}`);
}

// The tokens every standalone component needs
const buildTokens = () =>
  buildStandalone(
    "tokens",
    ["easings", "colors", "tokens", "shadows"].map((f) => `@import "./${f}.css" layer(ui);`).join("\n"),
    resolve(distDir, "tokens.css"),
  );

async function buildComponents() {
  await mkdir(componentsDist, { recursive: true });
  const files = (await readdir(componentsSrc)).filter((f) => f.endsWith(".css"));
  await Promise.all([...files.map(buildComponent), buildTokens()]);

  // The reset ships on its own too, for use next to single components
  const { code } = lcBundle({ filename: resolve(__dirname, "src/reset.css"), minify: true, targets });
  await writeFile(resolve(distDir, "reset.css"), `@layer ui-reset,ui;@layer ui-reset{${code}}`);
  console.log(`  dist/tokens.css, dist/reset.css and dist/components/*.css written (${files.length})`);

  await writeExports(files);
}

// esm.sh only resolves exact export paths, not wildcards, so every component gets its own entry
async function writeExports(files) {
  const pkgPath = resolve(__dirname, "package.json");
  const before = await readFile(pkgPath, "utf8");
  const pkg = JSON.parse(before);
  const components = Object.fromEntries(files.sort().map((f) => [`./${f}`, `./dist/components/${f}`]));

  pkg.exports = {
    ".": "./dist/ui.css",
    "./reset.css": "./dist/reset.css",
    "./tokens.css": "./dist/tokens.css",
    ...components,
    "./elements": "./dist/elements.js",
    "./behaviors": "./dist/behaviors.js",
    "./agent": "./dist/agent.js",
    "./check": "./dist/check.js",
    "./manifest.json": "./dist/manifest.json",
  };

  const after = JSON.stringify(pkg, null, 2) + "\n";
  if (after !== before) await writeFile(pkgPath, after);
}

// The JavaScript modules ship as they are, with no bundling
const scripts = ["elements.js", "behaviors.js", "agent.js", "check.js", "html.js"];

async function buildScripts() {
  await Promise.all(scripts.map((f) => copyFile(resolve(__dirname, "src", f), resolve(distDir, f))));
  console.log(`  dist/${scripts.join(", dist/")} written`);
}

// What each component file styles: elements, classes, attributes and custom properties.
// The docs build adds labels, descriptions and the API reference to this file
async function cssFacts(file) {
  const css = await readFile(resolve(componentsSrc, file), "utf8");
  const elements = new Set();
  const classes = new Map();
  const attributes = new Map();
  const defines = new Set();
  const reads = new Set();

  // A class used with a tag in every compound selector, like `article.card`, needs that tag.
  // `*` marks a class that also works on its own
  const walk = (selector) => {
    let compound = [];
    const flush = () => {
      const tags = compound.filter((p) => p.type === "type").map((p) => p.name);
      for (const p of compound) {
        if (p.type !== "class") continue;
        if (!classes.has(p.name)) classes.set(p.name, new Set());
        for (const t of tags.length ? tags : ["*"]) classes.get(p.name).add(t);
      }
      compound = [];
    };
    for (const part of selector) {
      if (part.type === "combinator") flush();
      else compound.push(part);
      if (part.type === "type") elements.add(part.name);
      else if (part.type === "attribute") {
        if (!attributes.has(part.name)) attributes.set(part.name, new Set());
        attributes.get(part.name).add(part.operation?.value ?? "*");
      } else if (part.selectors) part.selectors.forEach(walk);
    }
    flush();
  };

  // Nesting is flattened first, so every selector is complete
  const { code: flat } = lcTransform({
    filename: file,
    code: Buffer.from(css.replace(/^@import .+;\n?/gm, "")),
    targets: { chrome: 100 << 16 },
  });

  lcTransform({
    filename: file,
    code: flat,
    visitor: {
      Selector: walk,
      Variable: (v) => void (v.name.ident.startsWith("--lightningcss-") || reads.add(v.name.ident)),
      Declaration: { custom: (d) => void (d.name?.startsWith("--") && defines.add(d.name)) },
    },
  });

  const sorted = (set) => [...set].sort();
  return {
    css: `@erikt/ui/${file}`,
    imports: [...css.matchAll(/^@import "\.\/(.+?)\.css";/gm)].map((m) => m[1]),
    elements: sorted(elements),
    classes: Object.fromEntries([...classes].sort().map(([name, tags]) => [name, tags.has("*") ? ["*"] : sorted(tags)])),
    attributes: Object.fromEntries([...attributes].sort().map(([name, values]) => [name, sorted(values)])),
    variables: { defines: sorted(defines), reads: sorted(reads).filter((v) => !defines.has(v)) },
  };
}

// Every --ui-* and --ease-* token with its value as written in the source
async function tokenFacts() {
  const tokens = {};
  for (const f of ["tokens", "colors", "easings", "shadows"]) {
    const css = (await readFile(resolve(__dirname, "src", f + ".css"), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, name, value] of css.matchAll(/(--(?:ui|ease)-[\w-]+)\s*:\s*([^;]+);/g)) tokens[name] ??= value.replace(/\s+/g, " ").trim();
  }
  return tokens;
}

async function buildManifest() {
  const files = (await readdir(componentsSrc)).filter((f) => f.endsWith(".css")).sort();
  const { version } = JSON.parse(await readFile(resolve(__dirname, "package.json"), "utf8"));
  const components = {};
  for (const f of files) components[basename(f, ".css")] = await cssFacts(f);

  const manifest = { $schema: "./manifest.schema.json", name: "@erikt/ui", version, tokens: await tokenFacts(), components };
  await writeFile(resolve(distDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  await copyFile(resolve(__dirname, "src/manifest.schema.json"), resolve(distDir, "manifest.schema.json"));
  console.log(`  dist/manifest.json written (${files.length} components)`);
}

await mkdir(distDir, { recursive: true });
await buildCss();
await buildComponents();
await buildScripts();
await buildManifest();

if (watchMode) {
  const srcDir = resolve(__dirname, "src");
  const watcher = watch(srcDir, { recursive: true });
  console.log("  Watching src/ for changes...");
  for await (const event of watcher) {
    if (event.filename?.endsWith(".css")) {
      await buildCss();
      await buildComponents();
      await buildManifest();
    } else if (scripts.includes(event.filename)) {
      await buildScripts();
    }
  }
}
