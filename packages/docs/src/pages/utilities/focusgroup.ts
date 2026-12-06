import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { icon } from "../../icon";

const toc = [
  { id: "toolbar", label: "Toolbar" },
  { id: "menu", label: "Menu" },
  { id: "typeahead", label: "Typeahead" },
  { id: "tokens", label: "Tokens" },
  { id: "rules", label: "How it decides" },
];

const TOOLBAR = `<div focusgroup="toolbar" aria-label="Text formatting" class="flex gap-1">
  <button class="ghost square" aria-label="Bold" data-tooltip>${icon("bold")}</button>
  <button class="ghost square" aria-label="Italic" data-tooltip>${icon("italic")}</button>
  <button class="ghost square" aria-label="Underline" data-tooltip>${icon("underline")}</button>
  <button class="ghost square" aria-label="Link" data-tooltip>${icon("link")}</button>
</div>`;

const TOOLBAR_CODE = `<div focusgroup="toolbar" aria-label="Text formatting">
  <button class="ghost square" aria-label="Bold" data-tooltip>…</button>
  <button class="ghost square" aria-label="Italic" data-tooltip>…</button>
  <button class="ghost square" aria-label="Underline" data-tooltip>…</button>
  <button class="ghost square" aria-label="Link" data-tooltip>…</button>
</div>`;

const MENU = `<button popovertarget="fg-menu">Fruit ${icon("chevron-down")}</button>
<div id="fg-menu" popover>
  <menu focusgroup="menu">
    <li><button class="ghost">Apple</button></li>
    <li><button class="ghost">Apricot</button></li>
    <li><button class="ghost">Banana</button></li>
    <li><button class="ghost">Cherry</button></li>
    <li><button class="ghost">Mango</button></li>
  </menu>
</div>`;

const MENU_CODE = `<button popovertarget="fruit-menu">Fruit</button>
<div id="fruit-menu" popover>
  <menu focusgroup="menu">
    <li><button class="ghost">Apple</button></li>
    <li><button class="ghost">Apricot</button></li>
    <li><button class="ghost">Banana</button></li>
    <li><button class="ghost">Cherry</button></li>
    <li><button class="ghost">Mango</button></li>
  </menu>
</div>`;

export async function FocusgroupPage(path: string) {
  return Layout({
    title: "Focusgroup",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <h1>Focusgroup</h1>
          <p>
            Arrow keys move focus between the items of a toolbar, tablist, menu
            or listbox, and Tab moves past the whole group.
          </p>
        </hgroup>

        <p>
          <code>focusgroup</code> is an HTML attribute from Open UI. Chrome
          ships it natively. <a href="${url("/utilities/behaviors")}">Behaviors</a>
          polyfills it in every other browser, and turns itself off where the
          browser has it. So you write the standard attribute once, and it keeps
          working when the polyfill is gone.
        </p>

        <h2 id="toolbar">Toolbar</h2>
        <p>Click a button, then use the left and right arrow keys, Home and End.</p>
      </div>
      <div class="example">
        <div class="preview">${raw(TOOLBAR)}</div>
        <div class="code-block">${raw(await highlight(TOOLBAR_CODE))}</div>
      </div>

      <div class="prose">
        <h2 id="menu">Menu</h2>
        <p>
          A menu moves with the up and down arrows, and wraps from the last item
          to the first. The <code>&lt;menu&gt;</code> keeps its list semantics.
        </p>
      </div>
      <div class="example">
        <div class="preview">${raw(MENU)}</div>
        <div class="code-block">${raw(await highlight(MENU_CODE))}</div>
      </div>

      <div class="prose">
        <h2 id="typeahead">Typeahead</h2>
        <p>
          In a <code>menu</code>, <code>menubar</code> or <code>listbox</code>
          focusgroup, typing letters moves focus to the first item that starts
          with them. Type "ap" in the menu above to reach Apricot. Pressing the
          same letter again cycles through the items that start with it. The
          native attribute has no typeahead, so this part runs in every browser.
        </p>

        <h2 id="tokens">Tokens</h2>
        <p>
          The first token names the behavior. Optional modifiers follow, in any
          order.
        </p>
        <table class="align-left" style="--cols: auto auto 1fr">
          <thead>
            <tr><th>Behavior</th><th>Default</th><th>Role it adds to a plain <code>div</code></th></tr>
          </thead>
          <tbody>
            <tr><td><code>toolbar</code></td><td>inline</td><td><code>toolbar</code></td></tr>
            <tr><td><code>tablist</code></td><td>inline wrap</td><td><code>tablist</code>, items get <code>tab</code></td></tr>
            <tr><td><code>radiogroup</code></td><td>both axes, wrap</td><td><code>radiogroup</code>, items get <code>radio</code></td></tr>
            <tr><td><code>listbox</code></td><td>block</td><td><code>listbox</code>, items get <code>option</code></td></tr>
            <tr><td><code>menu</code></td><td>block wrap</td><td><code>menu</code>, items get <code>menuitem</code></td></tr>
            <tr><td><code>menubar</code></td><td>inline wrap</td><td><code>menubar</code>, items get <code>menuitem</code></td></tr>
            <tr><td><code>none</code></td><td></td><td>Takes the element and its content out of the group around it</td></tr>
          </tbody>
        </table>
        <table class="align-left" style="--cols: auto 1fr">
          <thead>
            <tr><th>Modifier</th><th>What it does</th></tr>
          </thead>
          <tbody>
            <tr><td><code>inline</code></td><td>Only the left and right arrows move focus (in a horizontal writing mode)</td></tr>
            <tr><td><code>block</code></td><td>Only the up and down arrows move focus</td></tr>
            <tr><td><code>wrap</code> / <code>nowrap</code></td><td>Whether focus goes from the last item to the first</td></tr>
            <tr><td><code>nomemory</code></td><td>Tab always enters at the start, not at the item focused last</td></tr>
            <tr><td><code>focusgroupstart</code></td><td>An attribute on an item: where Tab enters the group</td></tr>
          </tbody>
        </table>

        <h2 id="rules">How it decides</h2>
        <ul>
          <li>Items are the focusable elements inside the group, at any depth. A nested focusgroup has its own items.</li>
          <li>Disabled, hidden and inert items are skipped. So is content inside a popover or dialog in the group.</li>
          <li>Text fields keep their arrow keys. Radios with the same name count as one item, since the browser already moves between them.</li>
          <li>Right to left flips the inline arrows.</li>
          <li>Roles are only added to a plain <code>div</code> or <code>span</code> with no role. A <code>&lt;menu&gt;</code>, <code>&lt;ul&gt;</code> or <code>&lt;nav&gt;</code> keeps its own.</li>
          <li>Call <code>event.preventDefault()</code> on <code>keydown</code> to handle an arrow key yourself.</li>
        </ul>
      </div>
    `,
  });
}
