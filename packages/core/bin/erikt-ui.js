#!/usr/bin/env node
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const docsDir = fileURLToPath(new URL("../dist/docs", import.meta.url));
const port = Number(process.env.PORT) || 3456;
const { version } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const ansi = (open, close) => (text) => (useColor ? `\x1b[${open}m${text}\x1b[${close}m` : text);
const bold = ansi(1, 22);
const dim = ansi(2, 22);
const blue = ansi(34, 39);
const cyan = ansi(36, 39);
const green = ansi(32, 39);
const red = ansi(31, 39);

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

const usage = `Usage: npx @erikt/ui <command>

Commands:
  docs                 Serve the erikt/ui docs on http://localhost:${port}
  check [paths...]     Check HTML, Vue, Svelte, Astro and CSS files for mistakes.
                       Defaults to the current folder. Flags: --all (show info too), --json
  info <name>          Print the docs for a component or utility, as Markdown.
                       Flag: --json (print its manifest entry instead)
  list                 List every component with a one-line description`;

const distDir = fileURLToPath(new URL("../dist", import.meta.url));

async function loadManifest() {
  return JSON.parse(await readFile(join(distDir, "manifest.json"), "utf8").catch(() => "null"));
}

const CHECKED = new Set([".html", ".htm", ".vue", ".svelte", ".astro", ".css"]);
const SKIPPED_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".nuxt", ".svelte-kit", ".output", ".vercel", "coverage", ".astro"]);

async function* filesIn(path) {
  const info = await stat(path).catch(() => null);
  if (!info) return;
  if (info.isFile()) {
    yield path;
    return;
  }
  for (const entry of await readdir(path, { withFileTypes: true })) {
    if (entry.isDirectory() && !SKIPPED_DIRS.has(entry.name) && !entry.name.startsWith(".")) yield* filesIn(join(path, entry.name));
    else if (entry.isFile() && CHECKED.has(extname(entry.name))) yield join(path, entry.name);
  }
}

async function runCheck(args) {
  const { parse } = await import("../dist/html.js");
  const { check, checkCss } = await import("../dist/check.js");
  const json = args.includes("--json");
  const all = args.includes("--all");
  const paths = args.filter((a) => !a.startsWith("--"));
  const manifest = await loadManifest();
  const results = [];

  for (const root of paths.length ? paths : ["."]) {
    for await (const file of filesIn(root)) {
      const source = await readFile(file, "utf8");
      const issues = extname(file) === ".css" ? checkCss(source) : check(parse(source), { manifest });
      for (const { element, ...issue } of issues) {
        if (all || issue.severity !== "info") results.push({ file: relative(process.cwd(), file), ...issue });
      }
    }
  }

  const errors = results.filter((r) => r.severity === "error").length;
  if (json) {
    console.log(JSON.stringify({ errors, warnings: results.length - errors, issues: results }, null, 2));
  } else {
    const colorOf = { error: red, warning: (t) => ansi(33, 39)(t), info: dim };
    for (const r of results) {
      const where = `${r.file}${r.line ? `:${r.line}:${r.column ?? 1}` : ""}`;
      console.log(`${bold(where)}  ${colorOf[r.severity](r.severity)}  ${dim(r.rule)}\n  ${r.message}${r.fix ? `\n  ${dim("fix:")} ${r.fix}` : ""}\n`);
    }
    const summary = `${errors} error${errors === 1 ? "" : "s"}, ${results.length - errors} other issue${results.length - errors === 1 ? "" : "s"}`;
    console.log(results.length ? summary : green("No issues found"));
  }
  process.exit(errors ? 1 : 0);
}

// Finds a docs page by its last path segment, like `button` or `focusgroup`
async function findMarkdown(name) {
  const stack = [docsDir];
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (entry.isDirectory()) stack.push(join(dir, entry.name));
      else if (entry.name === `${name}.md`) return join(dir, entry.name);
    }
  }
  return null;
}

async function runInfo(args) {
  const name = args.find((a) => !a.startsWith("--"))?.toLowerCase().replace(/\s+/g, "-");
  if (!name) {
    console.error(red("Name a component, like `npx @erikt/ui info button`. `npx @erikt/ui list` shows them all."));
    process.exit(1);
  }
  const manifest = await loadManifest();
  const entry = manifest?.components?.[name] ?? manifest?.behaviors?.[name];
  if (args.includes("--json")) {
    if (!entry) {
      console.error(red(`No component named "${name}".`));
      process.exit(1);
    }
    console.log(JSON.stringify(entry, null, 2));
    return;
  }
  const file = await findMarkdown(name);
  if (file) console.log(await readFile(file, "utf8"));
  else if (entry) console.log(JSON.stringify(entry, null, 2));
  else {
    const names = Object.keys(manifest?.components ?? {});
    const near = names.filter((n) => n.includes(name) || name.includes(n));
    console.error(red(`No docs for "${name}".`) + (near.length ? ` Did you mean ${near.join(", ")}?` : " Run `npx @erikt/ui list`."));
    process.exit(1);
  }
}

async function runList() {
  const manifest = await loadManifest();
  if (!manifest) {
    console.error(red("manifest.json not found. Build it with `pnpm build` from the repo root."));
    process.exit(1);
  }
  const rows = Object.entries(manifest.components).filter(([, c]) => c.label);
  const width = Math.max(...rows.map(([n]) => n.length));
  for (const [name, c] of rows) console.log(`${name.padEnd(width)}  ${dim(c.description ?? "")}`);
  if (manifest.behaviors) {
    console.log(`\n${bold("Behaviors")} ${dim("(@erikt/ui/behaviors)")}`);
    for (const [name, b] of Object.entries(manifest.behaviors)) console.log(`${name.padEnd(width)}  ${dim(b.description)}`);
  }
}

async function resolveFile(urlPath) {
  const path = normalize(join(docsDir, decodeURIComponent(urlPath)));
  if (path !== docsDir && !path.startsWith(docsDir + sep)) return null;
  for (const candidate of [path, join(path, "index.html")]) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) return candidate;
  }
  return null;
}

function serveDocs() {
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    const file = await resolveFile(pathname).catch(() => null);
    if (!file) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });

  server.on("error", (err) => {
    console.error(red(err.code === "EADDRINUSE" ? `Port ${port} is already in use. Try PORT=${port + 1} npx @erikt/ui docs` : err.message));
    process.exit(1);
  });

  server.listen(port, () => {
    const url = `http://localhost:${port}/`;
    console.log(`
  ${bold(blue("erikt/ui"))} ${dim("docs")} ${dim(`v${version}`)}

  ${green("➜")}  ${bold("Local:")}  ${cyan(url)}
  ${dim("➜")}  ${dim("Press Ctrl+C to stop")}
`);
  });

  // Exit cleanly on Ctrl+C, so package runners like pnpm don't report the stop as a failure
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      server.closeAllConnections();
      server.close(() => process.exit(0));
    });
  }
}

const [command] = process.argv.slice(2);

if (command === "docs") {
  const info = await stat(docsDir).catch(() => null);
  if (!info?.isDirectory()) {
    console.error(red("Docs not found. Build them with `pnpm build` from the repo root."));
    process.exit(1);
  }
  serveDocs();
} else if (command === "check") {
  await runCheck(process.argv.slice(3));
} else if (command === "info") {
  await runInfo(process.argv.slice(3));
} else if (command === "list") {
  await runList();
} else {
  console.log(usage);
  process.exit(command && command !== "--help" && command !== "-h" ? 1 : 0);
}
