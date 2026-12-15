import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { icon } from "../../icon";

const toc = [
  { id: "toggle-group", label: "Toggle group" },
  { id: "select", label: "Select" },
  { id: "no-flash", label: "No flash on load" },
];

const RADIOS = `<fieldset role="group" aria-label="Color scheme">
  <label class="toggle square" aria-label="Light" data-tooltip>
    <input type="radio" name="color-scheme" value="light" />
    ${icon("sun")}
  </label>
  <label class="toggle square" aria-label="Dark" data-tooltip>
    <input type="radio" name="color-scheme" value="dark" />
    ${icon("moon")}
  </label>
  <label class="toggle square" aria-label="System" data-tooltip>
    <input type="radio" name="color-scheme" value="system" />
    ${icon("device-desktop")}
  </label>
</fieldset>`;

const RADIOS_CODE = `<fieldset role="group" aria-label="Color scheme">
  <label class="toggle square" aria-label="Light" data-tooltip>
    <input type="radio" name="color-scheme" value="light" />
    <svg>…</svg>
  </label>
  <label class="toggle square" aria-label="Dark" data-tooltip>
    <input type="radio" name="color-scheme" value="dark" />
    <svg>…</svg>
  </label>
  <label class="toggle square" aria-label="System" data-tooltip>
    <input type="radio" name="color-scheme" value="system" />
    <svg>…</svg>
  </label>
</fieldset>`;

const SELECT = `<label class="field">
  <span>Theme</span>
  <select name="color-scheme">
    <option value="system">System</option>
    <option value="light">Light</option>
    <option value="dark">Dark</option>
  </select>
</label>`;

const SNIPPET = `<script>
  try {
    const scheme = localStorage.getItem("ui-color-scheme");
    if (scheme === "light" || scheme === "dark") document.documentElement.style.colorScheme = scheme;
  } catch {}
</script>`;

export async function ColorSchemePage(path: string) {
  return Layout({
    title: "Color Scheme",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <h1>Color Scheme</h1>
          <p>
            Let people pick light, dark or system. Name the radios or the select
            <code>color-scheme</code>, and the choice applies and is remembered.
          </p>
        </hgroup>

        <p>
          erikt/ui follows <code>color-scheme</code>, so dark mode needs no
          extra CSS. <a href="${url("/utilities/behaviors")}">Behaviors</a> sets
          <code>color-scheme</code> on <code>&lt;html&gt;</code> when the
          control changes, saves it in <code>localStorage</code>, and checks the
          right control on the next visit. <code>system</code> follows the
          operating system.
        </p>

        <h2 id="toggle-group">Toggle group</h2>
        <p>This demo changes the color scheme of these docs.</p>
      </div>
      <div class="example">
        <div class="preview">${raw(RADIOS)}</div>
        <div class="code-block">${raw(await highlight(RADIOS_CODE))}</div>
      </div>
      <div class="prose">
        <p>
          More than one picker on a page, like one in the header and one in a
          mobile menu? Put each in its own <code>&lt;form&gt;</code>. Radios
          with the same name are one group per form, so without it only one
          picker shows a checked radio. A <code>&lt;select&gt;</code> needs no
          form.
        </p>
      </div>

      <div class="prose">
        <h2 id="select">Select</h2>
      </div>
      <div class="example">
        <div class="preview">${raw(SELECT)}</div>
        <div class="code-block">${raw(await highlight(SELECT))}</div>
      </div>

      <div class="prose">
        <h2 id="no-flash">No flash on load</h2>
        <p>
          The script loads as a module, after the first paint. Put this snippet
          in <code>&lt;head&gt;</code> so a saved dark scheme applies before
          anything is drawn.
        </p>
      </div>
      <div class="example">
        <div class="code-block">${raw(await highlight(SNIPPET))}</div>
      </div>
    `,
  });
}
