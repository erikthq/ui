import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "checked", label: "Checked" },
  { id: "with-label", label: "With label" },
  { id: "disabled", label: "Disabled" },
  { id: "indeterminate", label: "Indeterminate" },
  { id: "api-reference", label: "API reference" },
];

export const api: ApiRow[] = [
  { type: "State", values: ["el.indeterminate = true", "[data-indeterminate]"], description: "Shows a dash. Set the property in JavaScript, or the attribute with Behaviors loaded" },
  { type: "Disabled", values: ["[disabled]"], description: "Blocks the checkbox and fades it with its label" },
];

export async function CheckboxPage(path: string) {
  return Layout({
    title: "Checkbox",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Checkbox</h1>
            ${raw(titleActions(path, "checkbox"))}
          </div>
          <p>
            A native <code>&lt;input type="checkbox"&gt;</code> for toggling
            options.
          </p>
        </hgroup>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("checkbox"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
      </div>
      <div class="example">
        <div class="preview">
          <input type="checkbox" aria-label="Accept terms" />
        </div>
        <div class="code-block">
          ${raw(await highlight(`<input type="checkbox" aria-label="Accept terms" />`))}
        </div>
      </div>

      <div class="prose">
        <h2 id="checked">Checked</h2>
      </div>
      <div class="example">
        <div class="preview">
          <input type="checkbox" aria-label="Remember me" checked />
        </div>
        <div class="code-block">
          ${raw(await highlight(`<input type="checkbox" aria-label="Remember me" checked />`))}
        </div>
      </div>

      <div class="prose">
        <h2 id="with-label">With label</h2>
        <p>Wrap in a <code>&lt;label&gt;</code> to make the text clickable.</p>
      </div>
      <div class="example">
        <div class="preview" style="flex-direction:column;align-items:flex-start;gap:0.5rem">
          <label>
            <input type="checkbox" checked />
            Accept terms and conditions
          </label>
          <label>
            <input type="checkbox" />
            Subscribe to newsletter
          </label>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<label>
  <input type="checkbox" checked />
  Accept terms and conditions
</label>
<label>
  <input type="checkbox" />
  Subscribe to newsletter
</label>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="disabled">Disabled</h2>
      </div>
      <div class="example">
        <div class="preview" style="flex-direction:column;align-items:flex-start;gap:0.5rem">
          <label>
            <input type="checkbox" disabled />
            Disabled
          </label>
          <label>
            <input type="checkbox" disabled checked />
            Disabled checked
          </label>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<label>
  <input type="checkbox" disabled />
  Disabled
</label>
<label>
  <input type="checkbox" disabled checked />
  Disabled checked
</label>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="indeterminate">Indeterminate</h2>
        <p>
          A third state shown when only some child options are selected. HTML
          has no attribute for it, so set it in JavaScript:
          <code>checkbox.indeterminate = true</code>. With
          <a href="${url("/utilities/behaviors")}">Behaviors</a> loaded,
          <code>data-indeterminate</code> does it for you.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <label>
            <input type="checkbox" data-indeterminate />
            Select all
          </label>
        </div>
        <div class="code-block">
          ${raw(await highlight(`<label>
  <input type="checkbox" data-indeterminate />
  Select all
</label>

<!-- Or, without Behaviors -->
<script>
  document.querySelector("#select-all").indeterminate = true;
</script>`))}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
