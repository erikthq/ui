import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { icon } from "../../icon";

const toc = [
  { id: "usage", label: "Usage" },
  { id: "key-names", label: "Key names" },
  { id: "rules", label: "How it decides" },
];

const CODE = `<label class="field">
  <span>Search</span>
  <input type="search" placeholder="Search..." aria-keyshortcuts="Control+K Meta+K" data-suffix />
</label>

<button aria-keyshortcuts="Shift+N">
  New file <kbd>⇧N</kbd>
</button>`;

export async function KeyboardShortcutsPage(path: string) {
  return Layout({
    title: "Keyboard Shortcuts",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <h1>Keyboard Shortcuts</h1>
          <p>
            Put <code>aria-keyshortcuts</code> on a button or a field, and
            pressing the shortcut clicks the button or focuses the field.
          </p>
        </hgroup>

        <p>
          <code>aria-keyshortcuts</code> is the standard attribute that tells
          screen readers about a shortcut. HTML doesn't act on it.
          <a href="${url("/utilities/behaviors")}">Behaviors</a> does, so one
          attribute both announces and runs the shortcut. Show it to sighted
          users with <a href="${url("/components/kbd")}"><code>&lt;kbd&gt;</code></a>.
        </p>

        <h2 id="usage">Usage</h2>
        <p>Press Shift+N, or Control+K (Command+K on a Mac).</p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <label class="field" style="width: 16rem">
            <span>Search</span>
            <input type="search" placeholder="Search..." aria-keyshortcuts="Control+K Meta+K" />
          </label>
          <button aria-keyshortcuts="Shift+N" onclick="this.querySelector('output').value = Number(this.querySelector('output').value) + 1">
            ${raw(icon("file-plus"))} New file <kbd>⇧N</kbd>
            <output class="badge">0</output>
          </button>
        </div>
        <div class="code-block">${raw(await highlight(CODE))}</div>
      </div>

      <div class="prose">
        <h2 id="key-names">Key names</h2>
        <p>
          Join modifiers and the key with <code>+</code>. Separate alternatives
          with a space, like <code>Control+K Meta+K</code> for Windows and Mac.
        </p>
        <table class="align-left" style="--cols: auto 1fr">
          <thead>
            <tr><th>Write</th><th>For</th></tr>
          </thead>
          <tbody>
            <tr><td><code>Control</code>, <code>Meta</code>, <code>Alt</code>, <code>Shift</code></td><td>Modifiers. Meta is Command on a Mac</td></tr>
            <tr><td><code>K</code>, <code>7</code>, <code>/</code>, <code>?</code></td><td>The key's character. Letters ignore case</td></tr>
            <tr><td><code>Enter</code>, <code>Escape</code>, <code>Delete</code>, <code>ArrowUp</code>, <code>Space</code></td><td>Named keys, as in <code>KeyboardEvent.key</code></td></tr>
          </tbody>
        </table>

        <h2 id="rules">How it decides</h2>
        <ul>
          <li>A shortcut with no Control, Meta or Alt is ignored while you type in a text field.</li>
          <li>Disabled, hidden and inert elements are skipped. While a modal dialog is open, only shortcuts inside it work.</li>
          <li>Shift is only checked when you name it, since it changes the key itself, like <code>?</code>.</li>
          <li>The first element in the page that matches wins.</li>
        </ul>
      </div>
    `,
  });
}
