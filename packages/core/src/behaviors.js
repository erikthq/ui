// @erikt/ui/behaviors: the few things HTML and CSS can't do on their own.
// Load it once and every behavior turns on from attributes. Nothing to call:
//
//   <script type="module" src="https://esm.sh/@erikt/ui/behaviors"></script>
//
// - focusgroup:          arrow keys move focus inside a toolbar, tablist, menu or listbox.
//                        A polyfill of the HTML attribute. Browsers that have it use their own
// - typeahead:           in a menu, menubar or listbox focusgroup, typing jumps to the item that starts with the text
// - .combobox:           filters its list as you type, and the arrow keys pick an option.
//                        Also an input with role="combobox" whose aria-controls names a listbox
// - aria-keyshortcuts:   pressing the shortcut clicks or focuses the element
// - name="color-scheme": radios or a select that switch light, dark and system, and remember it
// - data-indeterminate:  sets a checkbox's indeterminate state, which has no HTML attribute

const doc = globalThis.document;
const nativeFocusgroup = doc ? "focusGroup" in HTMLElement.prototype : false;
const STORAGE_KEY = "ui-color-scheme";

const fold = (text) =>
  (text ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

const visible = (el) => el.checkVisibility?.({ visibilityProperty: true }) ?? el.getClientRects().length > 0;

function isTextField(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.isContentEditable || el.localName === "textarea" || el.localName === "select") return true;
  if (el.localName !== "input") return false;
  return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image"].includes(el.type);
}

// The native setter, so frameworks that track input values (React) see the change
function setValue(input, value) {
  const proto = input.localName === "textarea" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(input, value);
}

/* focusgroup ------------------------------------------------------------- */

// Defaults per behavior, as Chrome ships them
const BEHAVIORS = {
  toolbar: { axis: "inline", wrap: false, roles: ["toolbar", null] },
  tablist: { axis: "inline", wrap: true, roles: ["tablist", "tab"] },
  radiogroup: { axis: "both", wrap: true, roles: ["radiogroup", "radio"] },
  listbox: { axis: "block", wrap: false, roles: ["listbox", "option"] },
  menu: { axis: "block", wrap: true, roles: ["menu", "menuitem"] },
  menubar: { axis: "inline", wrap: true, roles: ["menubar", "menuitem"] },
};

const FOCUSABLE = "a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable=false])";
const managed = new WeakMap(); // item -> the tabindex attribute it had before
const memory = new WeakMap(); // group -> last focused item

function optionsOf(group) {
  const tokens = (group.getAttribute("focusgroup") ?? "").toLowerCase().split(/\s+/);
  const behavior = tokens.find((t) => t in BEHAVIORS);
  if (!behavior) return null;
  const defaults = BEHAVIORS[behavior];
  const inline = tokens.includes("inline");
  const block = tokens.includes("block");
  return {
    behavior,
    axis: inline === block ? (inline ? "both" : defaults.axis) : inline ? "inline" : "block",
    wrap: tokens.includes("nowrap") ? false : tokens.includes("wrap") || defaults.wrap,
    memory: !tokens.includes("nomemory"),
  };
}

const groupOf = (el) => el.parentElement?.closest("[focusgroup]");

// Items are focusable descendants that belong to this group and not to a nested one.
// Radios with the same name count once, like Tab does, since the browser moves between them
function itemsOf(group) {
  const radios = new Set();
  return [...group.querySelectorAll(FOCUSABLE)].filter((el) => {
    if (groupOf(el) !== group || el.getAttribute("focusgroup") === "none") return false;
    if (el.disabled || el.closest("[inert]") || !visible(el)) return false;
    if (el.tabIndex < 0 && !managed.has(el)) return false;
    for (let p = el.parentElement; p && p !== group; p = p.parentElement) if (p.hasAttribute("popover") || p.localName === "dialog") return false;
    if (el.type === "radio" && el.name) {
      if (radios.has(el.name)) return false;
      radios.add(el.name);
    }
    return true;
  });
}

function entryOf(group, items, options) {
  const remembered = memory.get(group);
  if (options.memory && items.includes(remembered)) return remembered;
  return items.find((el) => el.hasAttribute("focusgroupstart")) ?? items[0];
}

// One Tab stop per group: every item but the current one gets tabindex="-1"
function rove(group, current) {
  const options = optionsOf(group);
  if (!options) return;
  const items = itemsOf(group);
  const entry = current && items.includes(current) ? current : entryOf(group, items, options);
  for (const el of items) {
    if (el.type === "radio") continue;
    if (el === entry) {
      if (managed.has(el)) {
        const before = managed.get(el);
        before == null ? el.removeAttribute("tabindex") : el.setAttribute("tabindex", before);
        managed.delete(el);
      }
    } else if (!managed.has(el)) {
      managed.set(el, el.getAttribute("tabindex"));
      el.setAttribute("tabindex", "-1");
    }
  }
}

// Roles follow the behavior when the element has no semantics of its own, like the native attribute
function applyRoles(group) {
  const options = optionsOf(group);
  if (!options) return;
  const [containerRole, itemRole] = BEHAVIORS[options.behavior].roles;
  const generic = (el) => el.localName === "div" || el.localName === "span";
  if (!group.hasAttribute("role") && generic(group)) group.setAttribute("role", containerRole);
  if (!itemRole || group.getAttribute("role") !== containerRole) return;
  for (const el of itemsOf(group)) {
    if (!el.hasAttribute("role") && (generic(el) || el.localName === "button")) el.setAttribute("role", itemRole);
  }
}

function setupFocusgroups(root = doc) {
  for (const group of root.querySelectorAll("[focusgroup]")) {
    if (group.getAttribute("focusgroup") === "none") continue;
    applyRoles(group);
    if (!group.contains(doc.activeElement)) rove(group);
  }
}

function step(items, index, delta, wrap) {
  const next = index + delta;
  if (next >= 0 && next < items.length) return items[next];
  return wrap ? items[(next + items.length) % items.length] : null;
}

function onFocusgroupKey(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target;
  const group = groupOf(target);
  if (!group || isTextField(target) || target.type === "radio") return;
  const options = optionsOf(group);
  if (!options) return;
  const items = itemsOf(group);
  const index = items.indexOf(target);
  if (index === -1) return;

  const style = getComputedStyle(group);
  const vertical = style.writingMode.startsWith("vertical") || style.writingMode.startsWith("sideways");
  const rtl = style.direction === "rtl";
  const inlineKeys = vertical ? ["ArrowUp", "ArrowDown"] : rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
  const blockKeys = vertical ? (rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"]) : ["ArrowUp", "ArrowDown"];

  let next = null;
  if (options.axis !== "block" && inlineKeys.includes(event.key)) next = step(items, index, inlineKeys.indexOf(event.key) ? 1 : -1, options.wrap);
  else if (options.axis !== "inline" && blockKeys.includes(event.key)) next = step(items, index, blockKeys.indexOf(event.key) ? 1 : -1, options.wrap);
  else if (event.key === "Home") next = items[0];
  else if (event.key === "End") next = items[items.length - 1];
  else return;

  event.preventDefault();
  if (next && next !== target) next.focus();
}

function onFocusgroupFocus(event) {
  const group = groupOf(event.target);
  if (!group || !optionsOf(group)) return;
  memory.set(group, event.target);
  if (!nativeFocusgroup) rove(group, event.target);
}

/* typeahead -------------------------------------------------------------- */

let typed = "";
let typedTimer;

function onTypeahead(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.length !== 1 || (event.key === " " && !typed)) return;
  const target = event.target;
  if (isTextField(target)) return;
  const group = groupOf(target);
  const options = group && optionsOf(group);
  if (!options || !["menu", "menubar", "listbox"].includes(options.behavior)) return;

  clearTimeout(typedTimer);
  typedTimer = setTimeout(() => (typed = ""), 500);
  typed += fold(event.key);

  const items = itemsOf(group);
  const start = items.indexOf(target);
  // A repeated letter cycles through the items that start with it
  const repeat = typed.length > 1 && [...typed].every((c) => c === typed[0]);
  const query = repeat ? typed[0] : typed;
  const ordered = [...items.slice(start + 1), ...items.slice(0, start + 1)];
  const match = (repeat || typed.length === 1 ? ordered : [target, ...ordered]).find((el) => fold(el.textContent || el.getAttribute("aria-label")).startsWith(query));
  if (match) {
    event.preventDefault();
    match.focus();
  }
}

/* combobox --------------------------------------------------------------- */

// Two shapes. A .combobox holds an input and a popover with the options.
// An input with role="combobox" and aria-controls names a listbox that is
// always on screen, like a search dialog's results. It has no popup, so it
// never opens or closes. data-filter="none" goes on the listbox
let comboboxCount = 0;
let optionCount = 0;
const wired = new WeakSet();
let picking = false;

function partsOf(input) {
  if (input?.localName !== "input") return null;
  const box = input.parentElement;
  if (box?.classList.contains("combobox")) {
    const popup = [...box.children].find((c) => c.hasAttribute("popover"));
    if (!popup) return null;
    const list = popup.querySelector("menu, ul, ol, [role=listbox]") ?? popup;
    return { box, input, popup, list };
  }
  if (input.getAttribute("role") !== "combobox") return null;
  const list = doc.getElementById(input.getAttribute("aria-controls") ?? "");
  if (list?.getAttribute("role") !== "listbox" || list.hasAttribute("popover")) return null;
  return { box: null, input, popup: null, list };
}

// The combobox an option belongs to
function partsOfOption(target) {
  const option = target.closest?.('[role="option"]');
  const list = option?.closest('[role="listbox"]');
  if (!list) return null;
  const box = list.closest(".combobox");
  const input = box
    ? [...box.children].find((c) => c.localName === "input")
    : list.id && doc.querySelector(`input[role="combobox"][aria-controls="${CSS.escape(list.id)}"]`);
  const parts = partsOf(input);
  return parts?.list === list ? { parts, option } : null;
}

const optionsIn = (parts) => [...parts.list.querySelectorAll("button, a[href], [role=option]")].filter((o) => !o.closest("li[hidden], [hidden]"));
const isOpen = (parts) => !parts.popup || parts.popup.matches(":popover-open");
const ownFiltering = (parts) => (parts.box ?? parts.list).dataset.filter === "none";

function wireCombobox(parts) {
  const { input, popup, list } = parts;
  if (!popup || wired.has(input)) return;
  wired.add(input);
  const n = ++comboboxCount;
  if (!popup.id) popup.id = `ui-combobox-${n}`;
  if (popup.getAttribute("popover") !== "manual") popup.setAttribute("popover", "manual");
  if (!input.style.anchorName && getComputedStyle(input).anchorName === "none") {
    input.style.anchorName = `--ui-combobox-${n}`;
    popup.style.positionAnchor = `--ui-combobox-${n}`;
  }
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", popup.id);
  input.setAttribute("autocomplete", "off");
  list.setAttribute("role", "listbox");
  list.querySelectorAll(":scope > li").forEach((li) => li.setAttribute("role", "presentation"));
  list.querySelectorAll("button, a[href], [role=option]").forEach((option) => {
    option.setAttribute("role", "option");
    option.setAttribute("tabindex", "-1");
  });
}

function setActive(parts, option, scroll = true) {
  for (const o of parts.list.querySelectorAll('[aria-selected="true"]')) o.setAttribute("aria-selected", "false");
  if (!option) return parts.input.removeAttribute("aria-activedescendant");
  // Options the page adds later have no id yet
  if (!option.id) option.id = `ui-option-${++optionCount}`;
  option.setAttribute("aria-selected", "true");
  parts.input.setAttribute("aria-activedescendant", option.id);
  if (scroll) option.scrollIntoView({ block: "nearest" });
}

// Back on the input, the list shows its top again
function scrollToTop(el) {
  for (let node = el; node && node !== doc.body; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight && getComputedStyle(node).overflowY !== "visible") return void (node.scrollTop = 0);
  }
}

function openCombobox(parts) {
  wireCombobox(parts);
  if (!parts.popup) return;
  if (!isOpen(parts)) parts.popup.showPopover();
  parts.input.setAttribute("aria-expanded", "true");
}

function closeCombobox(parts) {
  setActive(parts, null);
  if (!parts.popup) return;
  if (isOpen(parts)) parts.popup.hidePopover();
  parts.input.setAttribute("aria-expanded", "false");
}

function filterCombobox(parts) {
  if (ownFiltering(parts)) return;
  const query = fold(parts.input.value);
  for (const li of parts.list.querySelectorAll(":scope > li")) {
    const option = li.querySelector("button, a[href], [role=option]");
    if (option) li.hidden = !fold(option.textContent).includes(query);
  }
}

function pick(parts, option) {
  const value = option.getAttribute("value") ?? option.dataset.value ?? option.textContent.trim();
  picking = true;
  setValue(parts.input, value);
  parts.input.dispatchEvent(new Event("input", { bubbles: true }));
  parts.input.dispatchEvent(new Event("change", { bubbles: true }));
  picking = false;
  closeCombobox(parts);
  parts.input.focus();
}

function onComboboxKey(event) {
  const parts = partsOf(event.target);
  if (!parts || event.defaultPrevented) return;
  const options = optionsIn(parts);
  const active = parts.list.querySelector('[aria-selected="true"]');
  const index = options.indexOf(active);

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!isOpen(parts)) {
      filterCombobox(parts);
      openCombobox(parts);
      return setActive(parts, event.key === "ArrowDown" ? optionsIn(parts)[0] : optionsIn(parts).at(-1));
    }
    if (event.altKey) return;
    // The input itself is the step between the last option and the first
    const steps = options.length + 1;
    const next = (((index + (event.key === "ArrowDown" ? 1 : -1) + 1) % steps) + steps) % steps;
    setActive(parts, options[next - 1] ?? null);
    if (next === 0) scrollToTop(parts.list);
  } else if (event.key === "Enter" && active && isOpen(parts)) {
    event.preventDefault();
    active.click();
  } else if (event.key === "Escape" && parts.popup && isOpen(parts)) {
    // A list that is always on screen leaves Escape to its dialog
    event.preventDefault();
    closeCombobox(parts);
  }
}

function onComboboxInput(event) {
  const parts = partsOf(event.target);
  if (!parts || picking) return;
  filterCombobox(parts);
  openCombobox(parts);
  setActive(parts, parts.input.value ? optionsIn(parts)[0] : null);
}

// A link goes where it points. Other options become the input's value
function onComboboxClick(event) {
  const found = partsOfOption(event.target);
  if (!found || found.option.matches("a[href]")) return;
  event.preventDefault();
  pick(found.parts, found.option);
}

/* aria-keyshortcuts ------------------------------------------------------ */

const KEY_NAMES = { space: " ", esc: "escape", plus: "+" };

function matchesShortcut(event, shortcut) {
  const parts = shortcut.split("+").map((p) => p.toLowerCase());
  const key = parts.pop() || "+";
  const mods = new Set(parts);
  const pressed = event.key.toLowerCase();
  if ((KEY_NAMES[key] ?? key) !== pressed) return false;
  // Shift is only compared when it's named, since it changes the key itself, like ? on Shift+/
  if (mods.has("shift") !== event.shiftKey && (mods.has("shift") || key.length > 1)) return false;
  return mods.has("control") === event.ctrlKey && mods.has("meta") === event.metaKey && mods.has("alt") === event.altKey;
}

function usable(el) {
  if (el.disabled || el.closest("[inert]") || !visible(el)) return false;
  const modal = doc.querySelector("dialog:modal");
  return !modal || modal.contains(el);
}

function onShortcut(event) {
  if (event.defaultPrevented || event.repeat) return;
  const typing = isTextField(event.target);
  for (const el of doc.querySelectorAll("[aria-keyshortcuts]")) {
    for (const shortcut of el.getAttribute("aria-keyshortcuts").trim().split(/\s+/)) {
      if (!matchesShortcut(event, shortcut)) continue;
      // Plain keys stay with text fields. Shortcuts with Control, Meta or Alt work everywhere
      if (typing && !/(^|\+)(control|meta|alt)\+/i.test(shortcut)) continue;
      if (!usable(el)) continue;
      event.preventDefault();
      if (isTextField(el)) {
        el.focus();
        el.select?.();
      } else el.click();
      return;
    }
  }
}

/* color scheme ----------------------------------------------------------- */

/** Sets the page to "light", "dark" or "system", and remembers it */
export function setColorScheme(scheme) {
  const value = scheme === "light" || scheme === "dark" ? scheme : "system";
  if (value === "system") doc.documentElement.style.removeProperty("color-scheme");
  else doc.documentElement.style.colorScheme = value;
  try {
    value === "system" ? localStorage.removeItem(STORAGE_KEY) : localStorage.setItem(STORAGE_KEY, value);
  } catch {}
  syncColorSchemeControls();
}

/** The scheme the person picked: "light", "dark" or "system" */
export function getColorScheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "system";
  } catch {
    return "system";
  }
}

function syncColorSchemeControls() {
  const scheme = getColorScheme();
  for (const control of doc.querySelectorAll('[name="color-scheme"]')) {
    if (control.type === "radio") control.checked = control.value === scheme || (scheme === "system" && !["light", "dark"].includes(control.value));
    else if (control.localName === "select") control.value = scheme;
  }
}

function onColorSchemeChange(event) {
  if (event.target.name === "color-scheme" && (event.target.type !== "radio" || event.target.checked)) setColorScheme(event.target.value);
}

/* setup ------------------------------------------------------------------ */

function setupIndeterminate(root = doc) {
  for (const box of root.querySelectorAll("input[type=checkbox][data-indeterminate]")) {
    if (wired.has(box)) continue;
    wired.add(box);
    box.indeterminate = true;
  }
}

/** Applies every behavior to the page again. Runs by itself when the page changes */
export function refresh() {
  if (!nativeFocusgroup) setupFocusgroups();
  for (const input of doc.querySelectorAll(".combobox > input")) {
    const parts = partsOf(input);
    if (parts) wireCombobox(parts);
  }
  setupIndeterminate();
  syncColorSchemeControls();
}

function start() {
  if (!doc || globalThis.__eriktUIBehaviors) return;
  globalThis.__eriktUIBehaviors = true;

  // Pages without the inline snippet from the docs still get the saved scheme, a moment later
  const saved = getColorScheme();
  if (saved !== "system") doc.documentElement.style.colorScheme = saved;

  if (!nativeFocusgroup) doc.addEventListener("keydown", onFocusgroupKey);
  doc.addEventListener("keydown", onTypeahead);
  doc.addEventListener("focusin", onFocusgroupFocus);
  doc.addEventListener("keydown", onComboboxKey);
  doc.addEventListener("keydown", onShortcut);
  doc.addEventListener("input", onComboboxInput);
  doc.addEventListener("click", onComboboxClick);
  doc.addEventListener("change", onColorSchemeChange);

  doc.addEventListener("focusin", (event) => {
    const parts = partsOf(event.target);
    if (!parts) return;
    if (!ownFiltering(parts)) for (const li of parts.list.querySelectorAll(":scope > li")) li.hidden = false;
    openCombobox(parts);
  });
  doc.addEventListener("focusout", (event) => {
    const parts = partsOf(event.target);
    if (parts && !(parts.popup ?? parts.list).contains(event.relatedTarget)) closeCombobox(parts);
  });
  // Keeps focus in the input when an option is pressed
  doc.addEventListener("pointerdown", (event) => {
    if (partsOfOption(event.target)) event.preventDefault();
  });
  doc.addEventListener("pointermove", (event) => {
    const found = partsOfOption(event.target);
    if (found && found.option.getAttribute("aria-selected") !== "true") setActive(found.parts, found.option, false);
  });

  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      refresh();
    });
  }).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["focusgroup", "data-indeterminate", "hidden", "disabled"] });

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", refresh, { once: true });
  else refresh();
}

start();
