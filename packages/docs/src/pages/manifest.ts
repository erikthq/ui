import { readFileSync } from "node:fs";
import { join } from "node:path";
import { components, behaviors } from "../layout";
import type { ApiRow } from "../components/api-reference";

declare const __CORE_DIST_DIR__: string;

const base = "https://ui.erikt.me";
const pages = import.meta.glob<{ api?: ApiRow[] }>("./components/*.ts", { eager: true });

type Facts = Record<string, unknown>;

// The core build writes what each CSS file styles. This adds what the docs know:
// label, description, docs URL, Markdown path and the API reference
export function ManifestData() {
  const core = JSON.parse(readFileSync(join(__CORE_DIST_DIR__, "manifest.json"), "utf8"));
  const facts: Record<string, Facts> = core.components ?? {};
  const merged: Record<string, Facts> = {};

  for (const c of components) {
    const name = c.path.split("/").pop()!;
    merged[name] = {
      label: c.label,
      description: c.description,
      ...(c.badge && { status: c.badge }),
      docs: base + c.path,
      markdown: `dist/docs${c.path}.md`,
      ...(facts[name] ?? { css: null }),
      ...(pages[`./components/${name}.ts`]?.api && { api: pages[`./components/${name}.ts`].api }),
    };
  }
  // CSS files with no page of their own, like shared pieces
  for (const [name, f] of Object.entries(facts)) merged[name] ??= f;

  return {
    ...core,
    docs: base,
    behaviors: Object.fromEntries(
      behaviors.map((b) => [b.name, { selector: b.selector, description: b.description, docs: base + b.path }]),
    ),
    components: merged,
  };
}
