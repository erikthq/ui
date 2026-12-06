import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { icon } from "../../icon";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "without-button", label: "Without button" },
  { id: "disabled", label: "Disabled" },
  { id: "with-separator", label: "With separator" },
  { id: "with-groups", label: "With groups" },
  { id: "api-reference", label: "API reference" },
];

const chevron = icon("chevron-down", { size: 14 });

export const api: ApiRow[] = [
  { type: "Disabled", values: ["[disabled]"], description: "Fades the select and blocks input" },
];

export async function SelectPage(path: string) {
  return Layout({
    title: "Select",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Select</h1>
            ${raw(titleActions(path, "select"))}
          </div>
          <p class="lead">
            A styled native <code>&lt;select&gt;</code> with a fully custom
            picker in supporting browsers.
          </p>
        </hgroup>

        <h3>Composed of</h3>
        <dl class="composition">
          <dt><a href="${url("/components/button")}"><code>Button</code></a></dt>
          <dd>The trigger, in the outlined style</dd>
        </dl>

        <p>
          In browsers that support <code>appearance: base-select</code> (Chrome
          135+), the picker opens as a styled popover matching the rest of the
          UI. Older browsers get the plain styled native select, from the same
          markup.
        </p>

        <p>
          The <code>&lt;button&gt;</code> and
          <code>&lt;selectedcontent&gt;</code> children are only used by
          supporting browsers; others ignore them and render the native control.
          They are optional. Without a <code>&lt;button&gt;</code>, the
          <code>&lt;select&gt;</code> itself is the trigger, and the picker is
          still styled.
        </p>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("select"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
      </div>
      <div class="example">
        <div class="preview">
          <select aria-label="Fruit">
            <button>
              <selectedcontent></selectedcontent>
              ${raw(chevron)}
            </button>
            <option>Apple</option>
            <option>Banana</option>
            <option>Cherry</option>
            <option>Mango</option>
          </select>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<select aria-label="Fruit">
  <button>
    <selectedcontent></selectedcontent>
    <svg><!-- chevron-down --></svg>
  </button>
  <option>Apple</option>
  <option>Banana</option>
  <option>Cherry</option>
  <option>Mango</option>
</select>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="without-button">Without button</h2>
        <p>
          Leave out the <code>&lt;button&gt;</code> to style the
          <code>&lt;select&gt;</code> directly. The picker still opens as a
          styled popover in supporting browsers.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <select aria-label="Fruit">
            <option>Apple</option>
            <option>Banana</option>
            <option>Cherry</option>
            <option>Mango</option>
          </select>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<select aria-label="Fruit">
  <option>Apple</option>
  <option>Banana</option>
  <option>Cherry</option>
  <option>Mango</option>
</select>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="disabled">Disabled</h2>
      </div>
      <div class="example">
        <div class="preview">
          <select aria-label="Fruit" disabled>
            <button>
              <selectedcontent></selectedcontent>
              ${raw(chevron)}
            </button>
            <option>Apple</option>
            <option>Banana</option>
          </select>
        </div>
        <div class="code-block">
          ${raw(await highlight(`<select aria-label="Fruit" disabled>...</select>`))}
        </div>
      </div>

      <div class="prose">
        <h2 id="with-separator">With separator</h2>
        <p>
          Use an <code>&lt;hr&gt;</code> between options to visually group
          choices.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <select aria-label="Fruit">
            <button>
              <selectedcontent></selectedcontent>
              ${raw(chevron)}
            </button>
            <option>Apple</option>
            <option>Banana</option>
            <option>Cherry</option>
            <hr />
            <option>Other</option>
          </select>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<select aria-label="Fruit">
  <button>
    <selectedcontent></selectedcontent>
    <svg><!-- chevron-down --></svg>
  </button>
  <option>Apple</option>
  <option>Banana</option>
  <option>Cherry</option>
  <hr />
  <option>Other</option>
</select>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="with-groups">With groups</h2>
        <p>
          Use <code>&lt;optgroup&gt;</code> to group related options under a
          section label.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <select aria-label="Fruit">
            <button>
              <selectedcontent></selectedcontent>
              ${raw(chevron)}
            </button>
            <optgroup label="Tropical">
              <option>Mango</option>
              <option>Papaya</option>
              <option>Pineapple</option>
            </optgroup>
            <optgroup label="Stone fruit">
              <option>Cherry</option>
              <option>Peach</option>
              <option>Plum</option>
            </optgroup>
          </select>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<select aria-label="Fruit">
  <button>
    <selectedcontent></selectedcontent>
    <svg><!-- chevron-down --></svg>
  </button>
  <optgroup label="Tropical">
    <option>Mango</option>
    <option>Papaya</option>
    <option>Pineapple</option>
  </optgroup>
  <optgroup label="Stone fruit">
    <option>Cherry</option>
    <option>Peach</option>
    <option>Plum</option>
  </optgroup>
</select>`),
          )}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
