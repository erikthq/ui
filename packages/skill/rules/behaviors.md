# Behaviors and agent tools

The stylesheet needs no JavaScript. Two optional modules cover the rest, and a CLI checks your work.

## Contents

- Behaviors
- Focusgroup
- Keyboard shortcuts
- Color scheme
- Check your markup
- Read the docs offline
- Operate and debug a running page
- Mark what an agent may do

---

## Behaviors

`@erikt/ui/behaviors` adds what HTML can't do yet. Load it once. Every behavior turns on from an attribute, and elements added later work too.

```html
<script type="module" src="https://esm.sh/@erikt/ui/behaviors"></script>
```

In an app, `import "@erikt/ui/behaviors";` once in the entry file.

| Attribute or selector | What it does |
| --- | --- |
| `focusgroup="toolbar"` (or `tablist`, `radiogroup`, `listbox`, `menu`, `menubar`) | Arrow keys, Home and End move focus between the items. One Tab stop. A polyfill of the HTML attribute |
| `focusgroup="menu"`, `"menubar"`, `"listbox"` | Typing letters jumps to the item that starts with them |
| `.combobox` | Opens on focus, filters as you type, arrow keys and Enter pick an option |
| `<input role="combobox" aria-controls="id">` + `<menu role="listbox" id="id">` | The same keys for a list that is always on screen, like search results or a command palette. Focus stays in the input. Link options navigate |
| `aria-keyshortcuts="Control+K Meta+K"` | Pressing the shortcut clicks the element, or focuses it if it's a text field |
| `name="color-scheme"` on radios or a select | Values `light`, `dark`, `system` set the page's color scheme and remember it |
| `data-indeterminate` on a checkbox | Starts it indeterminate |

Before you write a `keydown` listener, a roving `tabindex`, or `aria-activedescendant` code, check this table.

---

## Focusgroup

**Incorrect:**

```html
<div role="toolbar" onkeydown="/* arrow key handling */">
  <button tabindex="0">Bold</button>
  <button tabindex="-1">Italic</button>
</div>
```

**Correct:**

```html
<div focusgroup="toolbar" aria-label="Formatting">
  <button class="ghost square" aria-label="Bold" data-tooltip>…</button>
  <button class="ghost square" aria-label="Italic" data-tooltip>…</button>
</div>
```

- The first token is the behavior. Modifiers follow: `inline`, `block`, `wrap`, `nowrap`, `nomemory`.
- A plain `div` gets the matching role (`toolbar`, `menu`). A `<menu>` or `<ul>` keeps its own.
- `focusgroupstart` on an item makes Tab enter there.
- `focusgroup="none"` takes an element out of the group around it.

---

## Keyboard shortcuts

Use `aria-keyshortcuts` and show the keys with `<kbd>`. Separate alternatives with a space.

```html
<button aria-keyshortcuts="Control+S Meta+S">Save <kbd>⌘S</kbd></button>
<input type="search" aria-label="Search" aria-keyshortcuts="/" />
```

Shortcuts without Control, Meta or Alt are ignored while typing in a field.

---

## Color scheme

```html
<fieldset role="group" aria-label="Color scheme">
  <label class="toggle square" aria-label="Light" data-tooltip><input type="radio" name="color-scheme" value="light" /><svg><!-- sun --></svg></label>
  <label class="toggle square" aria-label="Dark" data-tooltip><input type="radio" name="color-scheme" value="dark" /><svg><!-- moon --></svg></label>
  <label class="toggle square" aria-label="System" data-tooltip><input type="radio" name="color-scheme" value="system" /><svg><!-- monitor --></svg></label>
</fieldset>
```

More than one radio picker on a page (a header and a mobile menu): put each in its own `<form>`. Radios with the same name are one group per form, so without it only one picker shows a checked radio. A `<select>` needs no form.

To avoid a flash of the wrong scheme, put this in `<head>`:

```html
<script>
  try {
    const scheme = localStorage.getItem("ui-color-scheme");
    if (scheme === "light" || scheme === "dark") document.documentElement.style.colorScheme = scheme;
  } catch {}
</script>
```

---

## Check your markup

After you write or change markup, run the checker and fix every error:

```bash
npx @erikt/ui check src            # HTML, Vue, Svelte, Astro and CSS
npx @erikt/ui check src --json     # machine-readable
```

It finds fields with no label, icon buttons with no name, broken `for`/`popovertarget`/`aria-*` ids, nested buttons, classes from other frameworks (`btn-primary`, `form-control`, `card-body`), classes on elements the library doesn't style, raw colors and `!important`. Each issue has a fix. It exits with 1 when there is an error.

JSX isn't parsed. For React, run `eriktUI.check()` in the browser instead (see below).

---

## Read the docs offline

The npm package ships the docs for its own version. Prefer them to guessing or fetching:

```bash
npx @erikt/ui list            # every component, one line each
npx @erikt/ui info dialog     # the dialog docs as Markdown
npx @erikt/ui info dialog --json
```

- Markdown files: `node_modules/@erikt/ui/dist/docs/components/<name>.md`
- `node_modules/@erikt/ui/dist/manifest.json` lists every component's classes (with the elements they work on), attribute values, custom properties, API reference and docs path, and every token with its value.
- Online: `https://ui.erikt.me/components/<name>.md` and `https://ui.erikt.me/llms-full.txt`.

---

## Operate and debug a running page

`@erikt/ui/agent` adds `window.eriktUI`. It reads native elements straight from the DOM, so it works on any page, in any framework, with no setup. If you can run JavaScript in the page (Playwright, a browser extension, devtools), use it instead of screenshots and clicks.

```js
eriktUI.snapshot(); // every control: ref, kind, label, section, value or state, actions
eriktUI.snapshot({ text: "billing" }); // filter
await eriktUI.act([
  { target: "Email", action: "fill", value: "a@b.co" },
  { target: "Billing > Auto renew", action: "uncheck" },
  { target: "Save", action: "press" },
]);
eriktUI.history(); // recent changes, person or agent, and JavaScript errors
await eriktUI.check(); // markup issues on the rendered page
```

- Actions: `press`, `fill`, `clear`, `check`, `uncheck`, `toggle`, `select`, `open`, `close`, `submit`, `reset`, `focus`, `read`, `expect`.
- `act` stops at the first failing step and says why: an unknown label lists close matches, a missing option lists the options, a rejected value says the page reset it.
- Targets inside a closed details, tab, popover or dialog are revealed first.
- To debug "the button does nothing" or "the value doesn't save", check `eriktUI.history()` for the events and errors, and `snapshot()` for the state.

Load it in development:

```html
<script type="module" src="https://esm.sh/@erikt/ui/agent"></script>
```

---

## Mark what an agent may do

| Attribute | Use it on |
| --- | --- |
| `data-agent-confirm="Deletes the project and all its files"` | Anything an agent must not do alone: delete, pay, send. Say what it does |
| `data-agent-secret` | A field an agent may fill but never read. Passwords, one-time codes and card fields are secret already |
| `data-agent-hidden` | An area an agent must not see, like recovery codes |

A step that fails with "Needs a person" must be done or approved by the user. Tell them what it does. Don't look for another way around it.
