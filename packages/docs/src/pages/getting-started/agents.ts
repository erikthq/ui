import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
// @ts-ignore: plain JavaScript from the core package, read by path like the CSS
import { rules } from "../../../../core/src/check.js";

const toc = [
  { id: "overview", label: "Overview" },
  { id: "docs", label: "Docs for agents" },
  { id: "manifest", label: "Manifest" },
  { id: "check", label: "Check" },
  { id: "operate", label: "Operate a page" },
  { id: "agents-md", label: "AGENTS.md" },
];

const MANIFEST_ENTRY = `{
  "button": {
    "label": "Button",
    "description": "Native button element with variants for every use case.",
    "docs": "https://ui.erikt.me/components/button",
    "markdown": "dist/docs/components/button.md",
    "css": "@erikt/ui/button.css",
    "classes": { "ghost": ["*"], "outlined": ["*"], "square": ["*"] },
    "attributes": { "aria-busy": ["*", "false"], "popovertarget": ["*"] },
    "variables": { "defines": ["--contrast-color"], "reads": ["--ui-primary"] },
    "api": [
      { "type": "Variant", "values": [".secondary", ".outlined", ".ghost", ".link"], "description": "Changes the surface. Pick one" }
    ]
  }
}`;

const AGENTS_MD = `## UI

This project uses @erikt/ui, a CSS library that styles native HTML elements.

- Write semantic HTML first. A <button> is already styled. Read the docs before you guess a class name:
  \`npx @erikt/ui info <component>\` prints the docs for the installed version. \`npx @erikt/ui list\` lists them all.
- After you change markup, run \`npx @erikt/ui check src\` and fix every error.
- In the browser, \`eriktUI.snapshot()\` lists the controls and their state, and \`eriktUI.history()\` shows what changed.`;

export async function AgentsPage(path: string) {
  return Layout({
    title: "AI Agents",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <h1>AI Agents</h1>
          <p>
            Everything in @erikt/ui that helps an agent build a page, check it,
            and operate it.
          </p>
        </hgroup>

        <h2 id="overview">Overview</h2>
        <dl class="composition">
          <dt><a href="${url("/getting-started/skills")}">Skill</a></dt>
          <dd>Teaches the agent the library before it writes anything</dd>
          <dt><a href="#docs">Docs for agents</a></dt>
          <dd>Every page as Markdown, offline and matched to the installed version</dd>
          <dt><a href="#manifest">Manifest</a></dt>
          <dd>Every component, class, attribute and token as JSON</dd>
          <dt><a href="#check">Check</a></dt>
          <dd>Finds markup mistakes and says how to fix each one</dd>
          <dt><a href="${url("/utilities/agent-bridge")}">Agent Bridge</a></dt>
          <dd>Reads and changes a running page without clicking</dd>
        </dl>

        <h2 id="docs">Docs for agents</h2>
        <p>
          Every docs page has a Markdown copy at the same path plus
          <code>.md</code>, like
          <a href="${url("/components/button.md")}"><code>/components/button.md</code></a>.
          <a href="${url("/llms.txt")}"><code>/llms.txt</code></a> lists them,
          and <a href="${url("/llms-full.txt")}"><code>/llms-full.txt</code></a>
          has them all in one file.
        </p>
        <p>
          The npm package ships the same files in
          <code>node_modules/@erikt/ui/dist/docs</code>, so an agent reads the
          docs for the version the project has, with no network. The CLI
          prints them:
        </p>
      </div>
      <div class="example">
        <div class="code-block window">
          ${raw(
            await highlight(
              `npx @erikt/ui list          # every component, one line each
npx @erikt/ui info dialog   # the dialog docs, as Markdown
npx @erikt/ui info dialog --json   # its manifest entry`,
              80,
              "bash",
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="manifest">Manifest</h2>
        <p>
          <code>@erikt/ui/manifest.json</code> describes every component. The
          build reads it from the CSS source, so it can't drift. It lists the
          elements, classes and attribute values each component styles, the
          custom properties it reads, its API reference and its docs. It also
          has every token with its value, and the behaviors.
        </p>
        <p>
          This entry is shortened. A class maps to the elements it works on. <code>["*"]</code> means any
          element. <code>"switch": ["input"]</code> means
          <code>.switch</code> only works on an <code>&lt;input&gt;</code>.
        </p>
      </div>
      <div class="example">
        <div class="code-block">${raw(await highlight(MANIFEST_ENTRY, 100, "json"))}</div>
      </div>

      <div class="prose">
        <h2 id="check">Check</h2>
        <p>
          <code>npx @erikt/ui check</code> reads HTML, Vue, Svelte, Astro and
          CSS files and reports mistakes, each with a fix. It exits with 1 when
          it finds an error, so it fits in CI. In a browser,
          <code>eriktUI.check()</code> runs the same rules on the rendered page,
          which also covers JSX.
        </p>
      </div>
      <div class="example">
        <div class="code-block window">
          ${raw(
            await highlight(
              `npx @erikt/ui check src           # errors and warnings
npx @erikt/ui check src --all     # info too
npx @erikt/ui check src --json    # for an agent or a script`,
              80,
              "bash",
            ),
          )}
        </div>
      </div>
      <div class="example">
        <div class="code-block window">
          ${raw(
            await highlight(
              `src/settings.html:14:5  error  control-name
  <input type="text"> has no label. A placeholder is not a label.
  fix: Wrap it in <label class="field"> with a <span> for the text, or add aria-label

src/settings.html:22:3  warning  foreign-class
  .btn-primary is not an erikt/ui class
  fix: A <button> with no class is already the primary button. Remove the class`,
              120,
              "bash",
            ),
          )}
        </div>
      </div>
      <div class="prose">
        <table class="align-left" style="--cols: auto auto 1fr">
          <thead><tr><th>Rule</th><th>Level</th><th>What it finds</th></tr></thead>
          <tbody>
            ${Object.entries(rules as Record<string, { severity: string; description: string }>).map(
              ([id, rule]) => html`<tr><td><code>${id}</code></td><td>${rule.severity}</td><td>${rule.description}</td></tr>`,
            )}
          </tbody>
        </table>

        <h2 id="operate">Operate a page</h2>
        <p>
          The <a href="${url("/utilities/agent-bridge")}">Agent Bridge</a> lets an
          agent read every control and change it in one call. It's also the
          quickest way to debug: <code>eriktUI.snapshot()</code> shows the state
          of every field, dialog and popover, and
          <code>eriktUI.history()</code> shows what changed and who changed it.
        </p>

        <h2 id="agents-md">AGENTS.md</h2>
        <p>
          Paste this into your project's <code>AGENTS.md</code> or
          <code>CLAUDE.md</code>, so every agent session knows the tools exist.
        </p>
      </div>
      <div class="example">
        <div class="code-block">${raw(await highlight(AGENTS_MD, 200, "bash"))}</div>
      </div>
    `,
  });
}
