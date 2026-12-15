import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "in-a-field", label: "In a field" },
  { id: "reading-the-value", label: "Reading the value" },
  { id: "always-visible-list", label: "Always-visible list" },
  { id: "api-reference", label: "API reference" },
];

export const api: ApiRow[] = [
  { type: "Filter", values: ["[hidden]"], description: "Hides an option. With none left the list shows No results" },
  { type: "Own filtering", values: ['[data-filter="none"]'], description: "On .combobox. Behaviors stops filtering, so you can fill the list yourself" },
  { type: "Value", values: ["[value]"], description: "On an option. Used as the input's value instead of the option's text" },
  { type: "Active", values: ['[aria-selected="true"]'], description: "The option the arrow keys are on. Set by Behaviors" },
  { type: "Always-visible list", values: ['role="combobox"', "aria-controls"], description: "On an input outside a .combobox. Names a listbox that stays on screen. Behaviors handles the keys" },
  { type: "Listbox", values: ['menu[role="listbox"]'], description: "The always-visible list. Takes data-filter=\"none\" to fill it yourself" },
];

export async function ComboboxPage(path: string) {
  return Layout({
    title: "Combobox",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Combobox <sup class="badge">WIP</sup></h1>
            ${raw(titleActions(path, "combobox"))}
          </div>
          <p>
            A searchable dropdown built from a text input and the native
            Popover API. CSS does the presentation.
            <a href="${url("/utilities/behaviors")}">Behaviors</a> opens it,
            filters it and handles the keys.
          </p>
        </hgroup>

        <h3>Composed of</h3>
        <dl class="composition">
          <dt><a href="${url("/components/text-field")}"><code>Text Field</code></a></dt>
          <dd>The search input you type in</dd>
          <dt><a href="${url("/components/popover")}"><code>Popover</code></a></dt>
          <dd>The surface the options open in</dd>
          <dt><a href="${url("/components/menu")}"><code>Menu</code></a></dt>
          <dd>The list of options</dd>
        </dl>

        <h3>Works with</h3>
        <dl class="composition">
          <dt><a href="${url("/components/field")}"><code>Field</code></a></dt>
          <dd>Label and hint text</dd>
        </dl>

        <p>
          Load <a href="${url("/utilities/behaviors")}"><code>@erikt/ui/behaviors</code></a>
          once. It opens the list on focus, filters it as you type, and lets
          the arrow keys and Enter pick an option while focus stays in the
          input. It adds the ARIA (<code>role="combobox"</code>,
          <code>aria-expanded</code>, <code>aria-activedescendant</code>) and
          anchors the popover to the input, so the markup stays plain.
        </p>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("combobox"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
      </div>
      <div class="example">
        <div class="preview">
          <div class="combobox" style="width: 14rem">
            <input type="search" placeholder="Search fruits..." aria-label="Fruit" />
            <div popover>
              <menu>
                <li><button class="ghost">Apple</button></li>
                <li><button class="ghost">Banana</button></li>
                <li><button class="ghost">Cherry</button></li>
                <li><button class="ghost">Mango</button></li>
                <li><button class="ghost">Pineapple</button></li>
              </menu>
            </div>
          </div>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<div class="combobox">
  <input type="search" placeholder="Search fruits..." aria-label="Fruit" />
  <div popover>
    <menu>
      <li><button class="ghost">Apple</button></li>
      <li><button class="ghost">Banana</button></li>
      <li><button class="ghost">Cherry</button></li>
      <li><button class="ghost">Mango</button></li>
      <li><button class="ghost">Pineapple</button></li>
    </menu>
  </div>
</div>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="in-a-field">In a field</h2>
        <p>Wrap with a <code>&lt;label&gt;</code> to attach a visible label.</p>
      </div>
      <div class="example">
        <div class="preview">
          <label class="field">
            <span>Favourite fruit</span>
            <div class="combobox">
              <input type="search" placeholder="Search..." />
              <div popover>
                <menu>
                  <li><button class="ghost">Apple</button></li>
                  <li><button class="ghost">Banana</button></li>
                  <li><button class="ghost">Cherry</button></li>
                  <li><button class="ghost">Mango</button></li>
                  <li><button class="ghost">Pineapple</button></li>
                </menu>
              </div>
            </div>
          </label>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<label class="field">
  <span>Favourite fruit</span>
  <div class="combobox">
    <input type="search" placeholder="Search..." />
    <div popover>
      <menu>
        <li><button class="ghost">Apple</button></li>
        <li><button class="ghost">Banana</button></li>
        <li><button class="ghost">Cherry</button></li>
      </menu>
    </div>
  </div>
</label>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="reading-the-value">Reading the value</h2>
        <p>
          Picking an option sets the input's value and fires
          <code>input</code> and <code>change</code>, so a form, React or Vue
          reads it like any input. An option's <code>value</code> attribute is
          used instead of its text when it has one.
        </p>
        <p>
          To filter yourself, like with results from a server, add
          <code>data-filter="none"</code> to the <code>.combobox</code> and
          replace the list on <code>input</code>. The keys and ARIA still work.
        </p>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(
            await highlight(`<div class="combobox" data-filter="none">
  <input type="search" aria-label="City" />
  <div popover>
    <menu></menu>
  </div>
</div>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="always-visible-list">Always-visible list</h2>
        <p>
          A search dialog or a command palette shows its results all the
          time, not in a popover. Give the input <code>role="combobox"</code>
          and <code>aria-controls</code> with the id of a
          <code>&lt;menu role="listbox"&gt;</code>. Behaviors then handles the
          arrow keys, <kbd>Enter</kbd> and the mouse, and focus stays in the
          input. A link option goes to its page. Other options set the input's
          value.
        </p>
        <p>
          The list filters as you type. To fill it yourself, add
          <code>data-filter="none"</code> to the list. The docs search works
          like this.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <input
            type="search"
            role="combobox"
            aria-controls="combobox-inline-list"
            aria-expanded="true"
            aria-autocomplete="list"
            autocomplete="off"
            aria-label="Command"
            placeholder="Type a command..."
          />
          <menu role="listbox" id="combobox-inline-list" aria-label="Commands">
            <li><button class="ghost" role="option" tabindex="-1">New file</button></li>
            <li><button class="ghost" role="option" tabindex="-1">Open recent</button></li>
            <li><button class="ghost" role="option" tabindex="-1">Save all</button></li>
            <li><button class="ghost" role="option" tabindex="-1">Close window</button></li>
          </menu>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<input
  type="search"
  role="combobox"
  aria-controls="commands"
  aria-expanded="true"
  aria-autocomplete="list"
  autocomplete="off"
  aria-label="Command"
/>
<menu role="listbox" id="commands" aria-label="Commands">
  <li><button class="ghost" role="option" tabindex="-1">New file</button></li>
  <li><button class="ghost" role="option" tabindex="-1">Open recent</button></li>
  <li><a class="button ghost" role="option" tabindex="-1" href="/settings">Settings</a></li>
</menu>`),
          )}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
