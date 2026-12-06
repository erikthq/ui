import { html, raw } from "hono/html";
import { Layout, behaviors, url } from "../../layout";
import { highlight } from "../../highlight";

const toc = [
  { id: "install", label: "Install" },
  { id: "what-it-does", label: "What it does" },
  { id: "dynamic-content", label: "Dynamic content" },
  { id: "javascript-api", label: "JavaScript API" },
];

export async function BehaviorsPage(path: string) {
  return Layout({
    title: "Behaviors",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <h1>Behaviors</h1>
          <p>
            One optional script for the few things HTML and CSS can't do yet.
            You turn each one on with an attribute. There is nothing to call.
          </p>
        </hgroup>

        <p>
          The stylesheet works without it. Load it when you need arrow keys in a
          toolbar or menu, a combobox that filters, keyboard shortcuts, or a
          color scheme switch that remembers the choice. Where a browser ships a
          feature natively, like <code>focusgroup</code>, the script steps
          aside.
        </p>

        <h2 id="install">Install</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await highlight(`<script type="module" src="https://esm.sh/@erikt/ui/behaviors"></script>`))}
        </div>
      </div>
      <div class="prose">
        <p>Or import it once from your app's entry file:</p>
      </div>
      <div class="example">
        <div class="code-block">${raw(await highlight(`import "@erikt/ui/behaviors";`, 80, "js"))}</div>
      </div>

      <div class="prose">
        <h2 id="what-it-does">What it does</h2>
        <table class="align-left" style="--cols: auto 1fr">
          <thead>
            <tr>
              <th>Attribute or selector</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            ${behaviors.map(
              (b) => html`
                <tr>
                  <td><a href="${url(b.path)}"><code>${b.selector}</code></a></td>
                  <td>${b.description}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>

        <h2 id="dynamic-content">Dynamic content</h2>
        <p>
          Events are handled on the document, so elements added later work too.
          A <code>MutationObserver</code> sets up new focusgroups, comboboxes
          and checkboxes as they appear. React, Vue and Svelte need no extra
          code.
        </p>

        <h2 id="javascript-api">JavaScript API</h2>
        <p>
          You rarely need these. They exist for a settings page or a test.
        </p>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(
            await highlight(
              `import { setColorScheme, getColorScheme, refresh } from "@erikt/ui/behaviors";

setColorScheme("dark"); // "light", "dark" or "system"
getColorScheme(); // "dark"
refresh(); // set up everything on the page again`,
              80,
              "js",
            ),
          )}
        </div>
      </div>
    `,
  });
}
