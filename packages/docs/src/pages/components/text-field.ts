import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { icon } from "../../icon";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "text", label: "Text" },
  { id: "with-icon", label: "With icon" },
  { id: "loading", label: "Loading" },
  { id: "api-reference", label: "API reference" },
];

export const api: ApiRow[] = [
  { type: "Prefix", values: ["[data-prefix]"], description: "Places the element at the start, inside the field" },
  { type: "Suffix", values: ["[data-suffix]"], description: "Places the element at the end, inside the field" },
  { type: "Loading", values: ["[aria-busy]"], description: "Shows a spinner in the field" },
];

export async function TextFieldPage(path: string) {
  return Layout({
    title: "Text Field",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Text Field</h1>
            ${raw(titleActions(path, "text-field"))}
          </div>
          <p class="lead">Styled native form inputs. No classes needed.</p>
        </hgroup>

        <h3>Works with</h3>
        <dl class="composition">
          <dt><a href="${url("/components/kbd")}"><code>Kbd</code></a></dt>
          <dd>Shortcut hint as a suffix</dd>
          <dt><a href="${url("/components/button")}"><code>Button</code></a></dt>
          <dd>Action as a suffix</dd>
          <dt><a href="${url("/components/loading")}"><code>Loading</code></a></dt>
          <dd>Spinner while the input is busy</dd>
        </dl>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("text-field"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="text">Text</h2>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <input type="text" placeholder="First name" aria-label="First name" style="width:100%" />
        </div>
        <div class="code-block">
          ${raw(
            await highlight('<input type="text" placeholder="First name" aria-label="First name" />'),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="with-icon">With icon</h2>
        <p>
          Wrap an input and adornments in a <code>&lt;label&gt;</code>. Add
          <code>data-prefix</code> for leading adornments and
          <code>data-suffix</code> for trailing ones.
        </p>
      </div>
      <div class="example">
        <div
          class="preview preview-padded"
          style="display:flex;flex-direction:column;gap:1rem"
        >
          <label style="width:100%">
            ${raw(icon("search", { attrs: "data-prefix" }))}
            <input type="search" placeholder="Search..." aria-label="Search" />
          </label>
          <label style="width:100%">
            ${raw(icon("mail", { attrs: "data-prefix" }))}
            <input type="email" placeholder="Enter your email" aria-label="Email" />
          </label>
          <label style="width:100%">
            ${raw(icon("credit-card", { attrs: "data-prefix" }))}
            <input type="text" placeholder="Card number" aria-label="Card number" />
            ${raw(icon("check", { attrs: "data-suffix" }))}
          </label>
          <label style="width:100%">
            <input type="text" placeholder="Card number" aria-label="Card number" />
            ${raw(icon("star", { attrs: "data-suffix" }))}
            ${raw(icon("info-circle", { attrs: "data-suffix" }))}
          </label>
          <label style="width:100%">
            <input type="text" placeholder="Search..." aria-label="Search" />
            <kbd data-suffix>⌘K</kbd>
          </label>
          <label style="width:100%">
            <input type="number" placeholder="0.00" aria-label="Price" />
            <small data-suffix>USD</small>
          </label>
          <label style="width:100%">
            <input type="text" placeholder="Enter invite code" aria-label="Invite code" />
            <button data-suffix class="secondary">Apply</button>
          </label>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<!-- leading icon -->
<label>
  <svg data-prefix>...</svg>
  <input type="search" placeholder="Search..." aria-label="Search" />
</label>

<!-- leading + trailing -->
<label>
  <svg data-prefix>...</svg>
  <input type="text" placeholder="Card number" aria-label="Card number" />
  <svg data-suffix>...</svg>
</label>

<!-- multiple trailing -->
<label>
  <input type="text" placeholder="Card number" aria-label="Card number" />
  <svg data-suffix>...</svg>
  <svg data-suffix>...</svg>
</label>

<!-- kbd shortcut hint -->
<label>
  <input type="text" placeholder="Search..." aria-label="Search" />
  <kbd data-suffix>⌘K</kbd>
</label>

<!-- text suffix -->
<label>
  <input type="number" placeholder="0.00" aria-label="Price" />
  <small data-suffix>USD</small>
</label>

<!-- button suffix -->
<label>
  <input type="text" placeholder="Enter invite code" aria-label="Invite code" />
  <button data-suffix>Apply</button>
</label>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="loading">Loading</h2>
        <p>
          Add <code>aria-busy</code> to the input to show a spinner. It
          works with or without adornments.
        </p>
      </div>
      <p class="callout">
        The input has to be wrapped in a <code>&lt;label&gt;</code>. The spinner
        is drawn on the label's <code>::before</code>.
      </p>
      <div class="example">
        <div
          class="preview preview-padded"
          style="display:flex;flex-direction:column;gap:1rem"
        >
          <label style="width:100%">
            <input style="width:100%" id="tf-loading-1" type="text" placeholder="Loading..." aria-label="Name" aria-busy />
          </label>
          <label style="width:100%">
            ${raw(icon("search", { attrs: "data-prefix" }))}
            <input style="width:100%" id="tf-loading-2" type="search" placeholder="Searching..." aria-label="Search" aria-busy />
          </label>
          <label style="display:flex;align-items:center;gap:0.5rem">
            <input
              type="checkbox"
              checked
              onchange="['tf-loading-1','tf-loading-2'].forEach(id => this.checked ? document.getElementById(id).setAttribute('aria-busy','true') : document.getElementById(id).removeAttribute('aria-busy'))"
            />
            Loading
          </label>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<!-- standalone input -->
<label>
  <input type="text" placeholder="Loading..." aria-label="Name" aria-busy />
</label>

<!-- with adornment -->
<label>
  <svg data-prefix>...</svg>
  <input type="search" placeholder="Searching..." aria-label="Search" aria-busy />
</label>`),
          )}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
