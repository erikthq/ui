// @erikt/ui/agent: lets an AI agent read and change a page without clicking through it.
// erikt/ui styles native elements, so the page already holds every value and state.
// This module reads them straight from the DOM. No component registration.
//
//   <script type="module" src="https://esm.sh/@erikt/ui/agent"></script>
//
// Then, from an agent that can run JavaScript in the page (Playwright, a browser
// extension, devtools), or through WebMCP tools (registerTools):
//
//   eriktUI.snapshot()                                      what's on the page
//   eriktUI.act([{ target: "Email", action: "fill", value: "a@b.co" }, { target: "Save", action: "press" }])
//   eriktUI.check()                                         markup mistakes, with fixes
//   eriktUI.history()                                       what changed, and who changed it
//   eriktUI.help                                            this text, longer
//
// Three attributes mark what an agent may do:
//   data-agent-confirm="Deletes the project"   a person must approve the action (see configure({ allow }))
//   data-agent-secret                          the agent may fill the field, never read it
//   data-agent-hidden                          the agent can't see or use anything inside

import { check as runCheck } from "./check.js";

const doc = globalThis.document;
const LIMIT = 150;
const OPTION_LIMIT = 50;

const config = { allow: null };
let acting = false;

/**
 * App-side settings. allow(step) decides steps on elements with data-agent-confirm:
 * return true (or a promise of true) to let it run. Without it, those steps fail
 */
export function configure(options = {}) {
  Object.assign(config, options);
}

/** True while an agent's step runs. Call it in your own event listeners to tell agent changes apart */
export const isAgentAction = () => acting;

/* refs ------------------------------------------------------------------- */

const refs = new WeakMap();
const elementsByRef = new Map();
let counter = 0;

function refOf(el) {
  let ref = refs.get(el);
  if (!ref) {
    ref = `e${++counter}`;
    refs.set(el, ref);
    elementsByRef.set(ref, new WeakRef(el));
  }
  return ref;
}

function elementOf(ref) {
  const el = elementsByRef.get(ref)?.deref();
  return el?.isConnected ? el : null;
}

/* reading ---------------------------------------------------------------- */

const fold = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
const squash = (text) => String(text ?? "").replace(/\s+/g, " ").trim();
const clip = (text, n = 200) => (text.length > n ? text.slice(0, n - 1) + "…" : text);

const shown = (el) => (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : el.getClientRects().length > 0);
// Checkboxes and radios are often visually hidden inside a styled label
const shownControl = (el) => shown(el) || [...(el.labels ?? [])].some(shown);
const offLimits = (el) => !!el.closest("[data-agent-hidden], [inert], [aria-hidden='true']");
const confirmOf = (el) => el.closest("[data-agent-confirm]")?.getAttribute("data-agent-confirm") || null;

function isSecret(el) {
  if (el.closest("[data-agent-secret], .otp")) return true;
  const auto = el.getAttribute("autocomplete") ?? "";
  return el.type === "password" || auto === "one-time-code" || auto.startsWith("cc-");
}

const SKIP_IN_LABEL = new Set(["input", "select", "textarea", "datalist", "small", "svg", "script", "style", "template", "button"]);

// Text of a node, leaving out controls, hints and hidden parts
function textOf(node) {
  if (node.nodeType === 3) return node.data;
  if (node.nodeType !== 1 || node.hidden || node.getAttribute("aria-hidden") === "true" || node.hasAttribute("popover")) return "";
  if (SKIP_IN_LABEL.has(node.localName)) return node.localName === "svg" ? node.querySelector("title")?.textContent ?? "" : "";
  if (node.localName === "img") return node.alt ?? "";
  return [...node.childNodes].map(textOf).join(" ");
}

function headingIn(el) {
  const heading = el.querySelector(":scope > header h1, :scope > header h2, :scope > header h3, :scope > header strong, :scope > header, h1, h2, h3, h4, legend, summary");
  return heading ? squash(textOf(heading)) : "";
}

function labelledBy(el) {
  const ids = el.getAttribute("aria-labelledby");
  return ids ? squash(ids.split(/\s+/).map((id) => doc.getElementById(id)?.textContent ?? "").join(" ")) : "";
}

function controlLabel(el) {
  for (const label of el.labels ?? []) {
    const span = label.classList.contains("field") ? label.querySelector(":scope > span:not([data-prefix]):not([data-suffix])") : null;
    const text = squash(span ? span.textContent : textOf(label));
    if (text) return text;
  }
  const field = el.closest("label.field, div.field");
  const span = field?.querySelector(":scope > span:not([data-prefix]):not([data-suffix])");
  return squash(span?.textContent);
}

/** The name a person would use for the element */
export function labelOf(el) {
  const name = labelledBy(el) || squash(el.getAttribute("aria-label"));
  if (name) return name;
  const tag = el.localName;
  if (tag === "input" || tag === "select" || tag === "textarea") {
    if (["submit", "button", "reset"].includes(el.type)) return el.value || el.type;
    return controlLabel(el) || squash(el.title) || squash(el.placeholder);
  }
  if (tag === "details") return squash(textOf(el.querySelector(":scope > summary") ?? el));
  if (tag === "dialog" || el.hasAttribute("popover")) {
    const trigger = el.id && doc.querySelector(`[popovertarget="${CSS.escape(el.id)}"], [commandfor="${CSS.escape(el.id)}"]`);
    return headingIn(el) || (trigger ? labelOf(trigger) : "") || el.id || "";
  }
  if (tag === "form" || tag === "fieldset" || tag === "section" || tag === "article" || tag === "nav" || tag === "aside") return headingIn(el) || el.getAttribute("name") || "";
  if (tag === "progress" || tag === "meter") return controlLabel(el);
  return squash(el.innerText ?? el.textContent) || squash(el.title) || squash(el.querySelector("img")?.alt);
}

const REGIONS = "dialog, [popover], fieldset, form, section, article, nav, aside, details, [role=tabpanel], [role=region], [role=group], [role=toolbar], tr";

// Up to two named places around the element, outer first, like "Settings > Notifications".
// A table row is named by its first cell, so "Jane Doe > Delete" finds the button on her row
function sectionOf(el) {
  const names = [];
  for (let region = el.parentElement?.closest(REGIONS); region && names.length < 2; region = region.parentElement?.closest(REGIONS)) {
    let name = "";
    if (region.localName === "tr") name = clip(squash(textOf(region.querySelector(":scope > th, :scope > td") ?? region)), 60);
    else if (region.matches("[role=tabpanel]")) name = tabOfPanel(region)?.label ?? "";
    else name = labelOf(region);
    if (name && !names.includes(name)) names.unshift(name);
  }
  return names.join(" > ");
}

// erikt/ui tabs pair the nth tab with the nth panel
function tabOfPanel(panel) {
  const tabs = panel.closest(".tabs");
  if (!tabs) return null;
  const panels = [...tabs.querySelectorAll("[role=tabpanel]")].filter((p) => p.closest(".tabs") === tabs);
  const labels = [...tabs.querySelectorAll("[role=tablist] label")].filter((l) => l.closest(".tabs") === tabs);
  const label = labels[panels.indexOf(panel)];
  const input = label?.querySelector("input");
  return input ? { input, label: squash(textOf(label)) } : null;
}

function kindOf(el) {
  const tag = el.localName;
  const role = el.getAttribute("role");
  if (tag === "input") {
    if (el.parentElement?.classList.contains("combobox") || el.list) return "combobox";
    if (el.type === "checkbox") return el.classList.contains("switch") || role === "switch" ? "switch" : "checkbox";
    if (el.type === "radio") return el.closest("[role=tablist]") ? "tabs" : "radiogroup";
    if (el.type === "range") return "slider";
    if (el.type === "file") return "file";
    if (["submit", "button", "reset", "image"].includes(el.type)) return "button";
    if (el.type === "hidden") return null;
    return "textbox";
  }
  if (tag === "textarea" || el.isContentEditable) return "textbox";
  if (tag === "select") return "select";
  if (tag === "button" || role === "button" || role === "menuitem" || role === "tab") return role === "switch" ? "switch" : "button";
  if (role === "switch") return "switch";
  if (tag === "a") return "link";
  if (tag === "details") return "disclosure";
  if (tag === "dialog") return el.classList.contains("drawer") ? "drawer" : "dialog";
  if (el.hasAttribute("popover")) return el.classList.contains("toast") ? "toast" : el.classList.contains("drawer") ? "drawer" : el.querySelector("menu") ? "menu" : "popover";
  if (tag === "progress" || tag === "meter") return tag;
  if (role === "alert" || role === "status") return role;
  if (tag === "form") return "form";
  return null;
}

const ACTIONS = {
  textbox: ["fill", "clear"],
  combobox: ["fill", "select", "clear"],
  checkbox: ["check", "uncheck", "toggle"],
  switch: ["check", "uncheck", "toggle"],
  radiogroup: ["select"],
  tabs: ["select"],
  select: ["select"],
  slider: ["fill"],
  button: ["press"],
  link: ["press"],
  disclosure: ["open", "close"],
  dialog: ["open", "close"],
  drawer: ["open", "close"],
  popover: ["open", "close"],
  menu: ["open", "close"],
  toast: ["close"],
  form: ["submit", "reset"],
  file: [],
  progress: [],
  meter: [],
  alert: [],
  status: [],
};

const CONTAINERS = new Set(["disclosure", "dialog", "drawer", "popover", "menu", "toast"]);
const isOpen = (el) => (el.localName === "details" || el.localName === "dialog" ? el.open : el.matches(":popover-open"));

function radiosOf(radio) {
  const scope = radio.form ?? radio.getRootNode();
  return [...scope.querySelectorAll(`input[type=radio][name="${CSS.escape(radio.name)}"]`)].filter((r) => r.form === radio.form);
}

function groupLabel(radio) {
  const group = radio.closest("fieldset, [role=radiogroup], [role=tablist], [role=group], .field, .color-swatch");
  if (!group) return radio.name;
  return labelledBy(group) || squash(group.getAttribute("aria-label")) || squash(group.querySelector(":scope > legend, :scope > span")?.textContent) || (group.matches("[role=tablist]") ? group.closest(".tabs")?.getAttribute("aria-label") || "Tabs" : "") || radio.name;
}

function optionsOfCombobox(el) {
  if (el.list) return [...el.list.options].map((o) => ({ label: o.label || o.value, value: o.value }));
  const popup = [...el.parentElement.children].find((c) => c.hasAttribute("popover"));
  return [...(popup?.querySelectorAll("li button, li a[href], [role=option]") ?? [])].map((o) => ({ label: squash(o.textContent), value: o.getAttribute("value") ?? o.dataset.value ?? squash(o.textContent) }));
}

/** What the agent sees of one element. Fields that are false or empty are left out */
export function describe(el) {
  const kind = kindOf(el);
  if (!kind) return null;
  const entry = { ref: refOf(el), kind, label: clip(labelOf(el), 120) };
  const section = sectionOf(el);
  if (section) entry.section = section;
  const secret = isSecret(el);

  if (kind === "radiogroup" || kind === "tabs") {
    const radios = radiosOf(el);
    const checked = radios.find((r) => r.checked);
    entry.label = groupLabel(el);
    entry.options = radios.map((r) => ({ label: clip(controlLabel(r) || squash(textOf(r.closest("label") ?? r)) || r.value, 80), value: r.value, ...(r.checked && { selected: true }), ...(r.disabled && { disabled: true }) }));
    if (checked) entry.value = entry.options[radios.indexOf(checked)].label;
  } else if (kind === "select") {
    entry.options = [...el.options].slice(0, OPTION_LIMIT).map((o) => ({ label: squash(o.label), value: o.value, ...(o.selected && { selected: true }), ...(o.disabled && { disabled: true }) }));
    if (el.options.length > OPTION_LIMIT) entry.moreOptions = el.options.length - OPTION_LIMIT;
    const selected = [...el.selectedOptions].map((o) => squash(o.label));
    entry.value = el.multiple ? selected : selected[0] ?? "";
    if (el.multiple) entry.multiple = true;
  } else if (kind === "checkbox" || kind === "switch") {
    entry.checked = el.localName === "input" ? el.checked : el.getAttribute("aria-checked") === "true";
    if (el.indeterminate) entry.mixed = true;
  } else if (kind === "textbox" || kind === "combobox" || kind === "slider") {
    const value = el.isContentEditable ? el.innerText : el.value;
    if (secret) entry.filled = !!value;
    else entry.value = clip(value ?? "", 500);
    if (el.type && el.type !== "text" && el.localName === "input") entry.type = el.type;
    if (kind === "slider" || el.type === "number") Object.assign(entry, el.min !== "" && { min: el.min }, el.max !== "" && { max: el.max }, el.step !== "" && { step: el.step });
    if (kind === "combobox") {
      const options = optionsOfCombobox(el);
      entry.options = options.slice(0, OPTION_LIMIT).map((o) => o.label);
      if (options.length > OPTION_LIMIT) entry.moreOptions = options.length - OPTION_LIMIT;
    }
  } else if (kind === "button") {
    const target = el.popoverTargetElement ?? (el.getAttribute("commandfor") && doc.getElementById(el.getAttribute("commandfor")));
    if (target) entry.opens = refOf(target);
    if (el.getAttribute("aria-pressed")) entry.pressed = el.getAttribute("aria-pressed") === "true";
    if (el.getAttribute("aria-expanded")) entry.expanded = el.getAttribute("aria-expanded") === "true";
    else if (target) entry.expanded = isOpen(target);
    if (el.type === "submit" && el.form) entry.submits = el.form.getAttribute("name") || el.form.id || "form";
  } else if (kind === "link") {
    entry.href = el.getAttribute("href");
    if (el.getAttribute("aria-current")) entry.current = el.getAttribute("aria-current");
  } else if (CONTAINERS.has(kind)) {
    entry.open = isOpen(el);
    if (kind === "dialog" && el.open) entry.modal = el.matches(":modal");
    if (kind === "toast") entry.text = clip(squash(el.innerText), 300);
  } else if (kind === "progress" || kind === "meter") {
    if (kind === "progress" && !el.hasAttribute("value")) entry.busy = true;
    else Object.assign(entry, { value: el.value, max: el.max });
  } else if (kind === "alert" || kind === "status") {
    entry.text = clip(squash(el.innerText), 300);
  } else if (kind === "form") {
    const invalid = [...el.elements].filter((f) => f.willValidate && !f.validity.valid);
    if (invalid.length) entry.invalid = invalid.map((f) => `${labelOf(f) || f.name}: ${f.validationMessage}`);
  } else if (kind === "file") {
    entry.needsPerson = "Files can only be picked by a person";
  }

  if (["textbox", "combobox", "select", "checkbox", "radiogroup", "slider"].includes(kind) && el.willValidate) {
    if (el.required) entry.required = true;
    if (!el.validity.valid) entry.invalid = el.validationMessage || "invalid";
  }
  if (el.disabled || el.getAttribute("aria-disabled") === "true") entry.disabled = true;
  if (el.getAttribute("aria-busy") === "true" && kind !== "progress") entry.busy = true;
  if (el.readOnly) entry.readonly = true;
  if (secret) entry.secret = true;
  const confirm = confirmOf(el);
  if (confirm) entry.confirm = confirm;
  const actions = ACTIONS[kind];
  if (actions.length && !entry.disabled) entry.actions = actions;
  return entry;
}

const CANDIDATES = "input, select, textarea, button, a[href], details, dialog, [popover], [role=button], [role=switch], [role=menuitem], progress, meter, [role=alert], [role=status], form, [contenteditable=true], [contenteditable='']";

// Every element an agent can see, one entry per radio group
function collect({ root = doc, hidden = false } = {}) {
  const modal = doc.querySelector("dialog:modal");
  const groups = new Set();
  const found = [];
  for (const el of root.querySelectorAll(CANDIDATES)) {
    if (offLimits(el)) continue;
    const kind = kindOf(el);
    if (!kind) continue;
    // A modal makes the rest of the page inert, except for other top-layer elements
    if (modal && !modal.contains(el) && !el.closest(":popover-open") && el !== modal) continue;
    const container = CONTAINERS.has(kind);
    const visible = container ? !el.parentElement || shown(el.parentElement) : kind === "checkbox" || kind === "radiogroup" || kind === "tabs" || kind === "switch" ? shownControl(el) : shown(el);
    if (!visible && !hidden) continue;
    if (kind === "radiogroup" || kind === "tabs") {
      const key = `${el.form ? refOf(el.form) : ""}/${el.name}`;
      if (el.name && groups.has(key)) continue;
      groups.add(key);
    }
    found.push({ el, visible });
  }
  return found;
}

/**
 * What's on the page. Options:
 *   text    only entries whose label, section or value contain this
 *   kind    only these kinds, like "button" or ["textbox", "select"]
 *   within  a ref or label: only entries inside that element
 *   hidden  also list elements in closed dialogs, popovers, details and tabs
 *   limit   most entries to return (150)
 */
export function snapshot(options = {}) {
  const { text, kind, within, hidden = false, limit = LIMIT } = options;
  let root = doc;
  if (within) {
    const found = resolve(within, { hidden: true });
    if (found.error) return { error: found.error };
    root = found.el;
  }
  const kinds = kind ? [kind].flat() : null;
  const query = text ? fold(text) : null;
  let entries = collect({ root, hidden })
    .map(({ el, visible }) => {
      const entry = describe(el);
      if (entry && !visible) entry.hidden = true;
      return entry;
    })
    .filter(Boolean);
  if (kinds) entries = entries.filter((e) => kinds.includes(e.kind));
  if (query) entries = entries.filter((e) => fold(`${e.label} ${e.section ?? ""} ${typeof e.value === "string" ? e.value : ""} ${e.text ?? ""}`).includes(query));
  const total = entries.length;
  const focused = doc.activeElement && doc.activeElement !== doc.body ? refOf(doc.activeElement) : null;
  const modal = doc.querySelector("dialog:modal");
  return {
    url: location.href,
    title: doc.title,
    ...(focused && { focused }),
    ...(modal && { modal: refOf(modal) }),
    entries: entries.slice(0, limit),
    ...(total > limit && { truncated: `${total - limit} more. Narrow with text, kind or within` }),
  };
}

/* targets ---------------------------------------------------------------- */

function candidateList(list) {
  return list
    .slice(0, 6)
    .map(({ entry }) => `${entry.ref} ${entry.kind} "${entry.label}"${entry.section ? ` in "${entry.section}"` : ""}`)
    .join("; ");
}

/**
 * Finds one element from a ref ("e12"), a label ("Email"), a label with its place
 * ("Billing > Auto renew"), or { ref | label | selector, kind, within }
 */
function resolve(target, { hidden = true } = {}) {
  if (target && typeof target === "object" && target.nodeType === 1) return { el: target };
  const spec = typeof target === "string" ? { label: target } : { ...target };
  const ref = spec.ref ?? (typeof spec.label === "string" && /^e\d+$/.test(spec.label) ? spec.label : null);
  if (ref) {
    const el = elementOf(ref);
    return el ? { el } : { error: `No element ${ref}. Refs change when the page re-renders. Take a new snapshot` };
  }
  if (spec.selector) {
    const el = doc.querySelector(spec.selector);
    return el ? { el } : { error: `No element matches ${spec.selector}` };
  }
  if (!spec.label) return { error: "A step needs a target: a ref, a label, or { selector }" };

  const parts = spec.label.split(/\s+>\s+/);
  const label = fold(parts.pop());
  const places = parts.map(fold);
  let root = doc;
  if (spec.within) {
    const found = resolve(spec.within);
    if (found.error) return found;
    root = found.el;
  }

  const scored = [];
  for (const { el, visible } of collect({ root, hidden })) {
    const entry = describe(el);
    if (!entry || (spec.kind && entry.kind !== spec.kind)) continue;
    const section = fold(entry.section);
    if (places.some((p) => !section.includes(p))) continue;
    const name = fold(entry.label);
    const score = name === label ? 3 : name.startsWith(label) ? 2 : name.includes(label) ? 1 : fold(entry.kind) === label ? 1 : 0;
    if (score) scored.push({ el, entry, score: score + (visible ? 0.5 : 0) });
  }
  if (!scored.length) {
    const words = label.split(" ").filter((w) => w.length > 2);
    const near = collect({ hidden })
      .map(({ el }) => ({ el, entry: describe(el) }))
      .filter(({ entry }) => entry && words.some((w) => fold(entry.label).includes(w)));
    return { error: `Nothing is labeled "${spec.label}".${near.length ? ` Close matches: ${candidateList(near)}` : " Take a snapshot to see the labels"}` };
  }
  const best = Math.max(...scored.map((s) => s.score));
  const top = scored.filter((s) => s.score === best);
  if (top.length > 1) return { error: `"${spec.label}" matches ${top.length} elements: ${candidateList(top)}. Use a ref, or put the place first, like "Section > Label"` };
  return { el: top[0].el };
}

/* acting ----------------------------------------------------------------- */

const wait = (ms = 16) => new Promise((r) => setTimeout(r, ms));

function setNativeValue(el, value) {
  const proto = el.localName === "textarea" ? HTMLTextAreaElement.prototype : el.localName === "select" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
}

function fire(el, ...types) {
  for (const type of types) el.dispatchEvent(new Event(type, { bubbles: true }));
}

// Opens whatever hides the element: a closed details, popover, dialog or tab
async function reveal(el) {
  const closed = [];
  for (let p = el.parentElement; p; p = p.parentElement) {
    if ((p.localName === "details" && !p.open) || (p.localName === "dialog" && !p.open) || (p.hasAttribute("popover") && !p.matches(":popover-open"))) closed.unshift(p);
    if (p.matches("[role=tabpanel]") && !shown(p)) closed.unshift(p);
  }
  for (const p of closed) {
    if (p.matches("[role=tabpanel]")) tabOfPanel(p)?.input.click();
    else await setOpen(p, true);
  }
  await wait();
}

async function setOpen(el, open) {
  if (isOpen(el) === open) return;
  if (el.localName === "details") {
    el.open = open;
    return;
  }
  // The trigger keeps anchor positioning and app handlers working
  const trigger = el.id && [...doc.querySelectorAll(`[popovertarget="${CSS.escape(el.id)}"], [commandfor="${CSS.escape(el.id)}"]`)].find((t) => shown(t) && !t.disabled);
  if (open && trigger) {
    trigger.click();
    await wait();
    if (isOpen(el)) return;
  }
  if (el.localName === "dialog") open ? el.showModal() : el.close();
  else open ? el.showPopover() : el.hidePopover();
}

function findOption(options, value) {
  const wanted = fold(value);
  return options.find((o) => fold(o.label) === wanted || fold(o.value) === wanted) ?? options.find((o) => fold(o.label).startsWith(wanted));
}

function stateOf(el) {
  const entry = describe(el);
  if (!entry) return undefined;
  if ("checked" in entry) return entry.checked;
  if ("open" in entry) return entry.open;
  if ("value" in entry) return entry.value;
  return entry.label;
}

async function perform(el, action, value) {
  const kind = kindOf(el);
  switch (action) {
    case "press":
    case "click":
      el.click();
      return;
    case "focus":
      el.focus();
      return;
    case "fill":
    case "clear": {
      const text = action === "clear" ? "" : String(value ?? "");
      if (kind === "checkbox" || kind === "switch" || kind === "radiogroup") throw new Error(`Use check, uncheck or select on a ${kind}`);
      el.focus();
      if (el.isContentEditable) {
        el.textContent = text;
        fire(el, "input");
        return;
      }
      setNativeValue(el, text);
      fire(el, "input", "change");
      await wait();
      if (el.type !== "file" && String(el.value) !== text && !(kind === "slider" && Number(el.value) === Number(text))) {
        throw new Error(el.value === "" && text ? `The field rejected "${text}". ${el.type === "date" ? "Date fields take yyyy-mm-dd" : el.type === "number" ? "It takes a number" : "Check its format"}` : `The page changed the value to "${el.value}"`);
      }
      return;
    }
    case "check":
    case "uncheck":
    case "toggle": {
      if (kind !== "checkbox" && kind !== "switch") throw new Error(`${action} works on checkboxes and switches, not a ${kind}`);
      const current = el.localName === "input" ? el.checked : el.getAttribute("aria-checked") === "true";
      const wanted = action === "toggle" ? !current : action === "check";
      if (current !== wanted) el.click();
      await wait();
      const now = el.localName === "input" ? el.checked : el.getAttribute("aria-checked") === "true";
      if (now !== wanted) throw new Error("The page changed it back");
      return;
    }
    case "select": {
      if (kind === "select") {
        const options = [...el.options].map((o) => ({ label: o.label, value: o.value, option: o }));
        const wanted = [value].flat();
        const picks = wanted.map((v) => findOption(options, v));
        const missing = wanted.filter((_, i) => !picks[i]);
        if (missing.length) throw new Error(`No option "${missing.join('", "')}". Options: ${options.map((o) => o.label).slice(0, 30).join(", ")}`);
        if (el.multiple) for (const o of el.options) o.selected = picks.some((p) => p.option === o);
        else setNativeValue(el, picks[0].value);
        fire(el, "input", "change");
        return;
      }
      if (kind === "radiogroup" || kind === "tabs") {
        const radios = radiosOf(el);
        const options = radios.map((r) => ({ label: controlLabel(r) || squash(textOf(r.closest("label") ?? r)) || r.value, value: r.value, radio: r }));
        const pick = findOption(options, value);
        if (!pick) throw new Error(`No option "${value}". Options: ${options.map((o) => o.label).join(", ")}`);
        if (pick.radio.disabled) throw new Error(`"${pick.label}" is disabled`);
        pick.radio.click();
        return;
      }
      if (kind === "combobox") {
        await perform(el, "fill", value);
        const popup = [...el.parentElement.children].find((c) => c.hasAttribute("popover"));
        if (!popup) return;
        const options = [...popup.querySelectorAll("li button, li a[href], [role=option]")].map((o) => ({ label: squash(o.textContent), value: o.getAttribute("value") ?? squash(o.textContent), option: o }));
        const pick = findOption(options, value);
        if (!pick) throw new Error(`No option "${value}". Options: ${options.map((o) => o.label).slice(0, 30).join(", ")}`);
        pick.option.click();
        return;
      }
      throw new Error(`select works on selects, radio groups, tabs and comboboxes, not a ${kind}`);
    }
    case "open":
    case "close":
      if (!CONTAINERS.has(kind)) throw new Error(`${action} works on dialogs, popovers, menus, drawers and details, not a ${kind}. To open one from a button, press the button`);
      await setOpen(el, action === "open");
      return;
    case "submit":
    case "reset": {
      const form = el.localName === "form" ? el : el.form ?? el.closest("form");
      if (!form) throw new Error("This element is not in a form");
      if (action === "reset") return form.reset();
      const invalid = [...form.elements].filter((f) => f.willValidate && !f.validity.valid);
      if (invalid.length) throw new Error(`The form has invalid fields: ${invalid.map((f) => `${labelOf(f) || f.name} (${f.validationMessage})`).join("; ")}`);
      form.requestSubmit();
      return;
    }
    default:
      throw new Error(`Unknown action "${action}". Actions: press, fill, clear, check, uncheck, toggle, select, open, close, submit, reset, focus, read, expect`);
  }
}

/**
 * Runs steps in order and stops at the first that fails. Each step:
 *   { target, action, value }
 * target is a ref ("e12"), a label ("Email"), "Place > Label", or { ref | label | selector, kind, within }.
 * action is press, fill, clear, check, uncheck, toggle, select, open, close, submit, reset, focus, read or expect.
 * Returns { ok, steps: [{ ok, ref, action, after | text | error }], error? }
 */
export async function act(steps) {
  const list = [steps].flat();
  const results = [];
  for (const [index, step] of list.entries()) {
    const fail = (error) => {
      results.push({ ok: false, action: step.action, error });
      return { ok: false, failed: index, error, steps: results };
    };
    const found = resolve(step.target ?? step.ref ?? step.label ?? (step.selector && { selector: step.selector }));
    if (found.error) return fail(found.error);
    const el = found.el;
    if (offLimits(el)) return fail("This element is off-limits to agents (data-agent-hidden or inert)");

    const kind = kindOf(el);
    const visible = CONTAINERS.has(kind) || (kind === "checkbox" || kind === "radiogroup" || kind === "tabs" || kind === "switch" ? shownControl(el) : shown(el));
    if (!visible && step.action !== "read" && step.action !== "expect") {
      await reveal(el);
      if (!(kind === "checkbox" || kind === "radiogroup" || kind === "tabs" || kind === "switch" ? shownControl(el) : shown(el))) return fail("The element is hidden and could not be revealed");
    }

    const ref = refOf(el);
    if (step.action === "read") {
      if (isSecret(el)) return fail("This element is secret (data-agent-secret). Its content can't be read");
      results.push({ ok: true, ref, action: "read", text: clip(squash(el.innerText ?? el.textContent), 4000) });
      continue;
    }
    if (step.action === "expect") {
      const actual = stateOf(el);
      const pass = typeof step.value === "boolean" ? actual === step.value : fold(Array.isArray(actual) ? actual.join(", ") : actual).includes(fold(step.value));
      if (!pass) return fail(`Expected ${JSON.stringify(step.value)}, found ${JSON.stringify(actual)}`);
      results.push({ ok: true, ref, action: "expect" });
      continue;
    }

    if (el.disabled || el.getAttribute("aria-disabled") === "true") return fail(`"${labelOf(el)}" is disabled`);
    const confirm = confirmOf(el);
    if (confirm) {
      const allowed = config.allow ? await config.allow({ ...step, ref, label: labelOf(el), confirm }) : false;
      if (!allowed) return fail(`Needs a person: ${confirm}. Ask them to do it, or to approve it`);
    }

    const intent = new CustomEvent("agent-action", { bubbles: true, cancelable: true, detail: { action: step.action, value: step.value } });
    if (!el.dispatchEvent(intent)) return fail("The page refused this action");

    acting = true;
    try {
      await perform(el, step.action, step.value);
    } catch (error) {
      acting = false;
      return fail(error.message);
    }
    acting = false;
    await wait();
    results.push({ ok: true, ref, action: step.action, after: el.isConnected ? describe(el) : "removed" });
  }
  return { ok: true, steps: results };
}

/* history ---------------------------------------------------------------- */

const log = [];
const listeners = new Set();

function record(item) {
  const last = log.at(-1);
  // Typing is one change, not one per key
  if (last && item.event === "input" && last.event === "input" && last.ref === item.ref && item.time - last.time < 1000) {
    Object.assign(last, item);
  } else {
    log.push(item);
    if (log.length > 100) log.shift();
  }
  for (const fn of listeners) fn(item);
}

function onChange(event) {
  const el = event.target;
  if (el?.nodeType !== 1 || offLimits(el)) return;
  const target = event.type === "click" ? el.closest("button, a[href], [role=button], [role=menuitem]") : el;
  if (!target || !kindOf(target)) return;
  const entry = describe(target);
  if (!entry) return;
  const { ref, kind, label, section } = entry;
  const state = entry.secret ? { filled: entry.filled } : "checked" in entry ? { checked: entry.checked } : "open" in entry ? { open: entry.open } : "value" in entry ? { value: entry.value } : {};
  record({ time: Date.now(), event: event.type, ref, kind, label, ...(section && { section }), ...state, source: acting ? "agent" : "user" });
}

/** Recent changes, oldest first: input, change, toggle, close, submit, press and errors. Options: { since: timestamp, limit } */
export function history({ since = 0, limit = 50 } = {}) {
  return log.filter((r) => r.time > since).slice(-limit);
}

/** Calls fn with every change as it happens. Returns a function that stops it */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/* check ------------------------------------------------------------------ */

let manifest;

/** Checks the live page for markup mistakes. Returns { errors, warnings, issues: [{ rule, severity, message, fix, ref, path }] } */
export async function check({ all = false } = {}) {
  // Next to this file when it's served from node_modules or a CDN that keeps the files as they are
  for (const url of [new URL("./manifest.json", import.meta.url), "https://cdn.jsdelivr.net/npm/@erikt/ui/dist/manifest.json"]) {
    manifest ??= await fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  const issues = runCheck(doc, { manifest })
    .filter((i) => all || i.severity !== "info")
    .map(({ element, line, column, ...issue }) => ({ ...issue, ...(element && { ref: refOf(element) }) }));
  const errors = issues.filter((i) => i.severity === "error").length;
  return { errors, warnings: issues.length - errors, issues, ...(!manifest && { note: "manifest.json could not be loaded, so class names were not checked" }) };
}

/* tools ------------------------------------------------------------------ */

const target = {
  description: 'A ref from snapshot, like "e12". Or a label, like "Email". Put the place first when two share a label: "Billing > Email". Or { "selector": "css" }',
  anyOf: [{ type: "string" }, { type: "object", properties: { ref: { type: "string" }, label: { type: "string" }, selector: { type: "string" }, kind: { type: "string" }, within: { type: "string" } } }],
};

/** JSON Schema tool definitions, for model APIs and WebMCP */
export const tools = [
  {
    name: "ui_snapshot",
    description: "Lists the controls on the page: fields with their values, checkboxes, selects with their options, buttons, links, dialogs and popovers with their open state, alerts and forms. Each has a ref for ui_act. Elements in closed dialogs and tabs are left out unless hidden is true.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Only entries whose label, section or value contain this" },
        kind: { description: "Only these kinds: textbox, combobox, checkbox, switch, radiogroup, tabs, select, slider, button, link, disclosure, dialog, drawer, popover, menu, toast, form, alert, status, progress, meter, file", anyOf: [{ type: "string" }, { type: "array", items: { type: "string" } }] },
        within: { type: "string", description: "A ref or label. Only entries inside it" },
        hidden: { type: "boolean", description: "Also list elements in closed dialogs, popovers, details and tabs" },
      },
    },
  },
  {
    name: "ui_act",
    description:
      'Runs steps in order and stops at the first that fails, so put the save last. A target can be a label, so you can plan the steps without a snapshot first. Closed details, tabs, popovers and dialogs open by themselves when a step needs what is inside. Actions: press (buttons, links), fill and clear (text fields, sliders), check, uncheck and toggle (checkboxes, switches), select (selects, radio groups, tabs, comboboxes: value is the option label), open and close (dialogs, popovers, menus, details), submit and reset (forms), focus, read (returns the text), expect (fails unless the value or state matches; changes nothing). A step that fails with "Needs a person" must be done or approved by the person: tell them what it does. Example: [{ "target": "Display name", "action": "fill", "value": "Acme" }, { "target": "Notifications > Email", "action": "check" }, { "target": "Save", "action": "press" }]',
    inputSchema: {
      type: "object",
      required: ["steps"],
      properties: {
        steps: {
          type: "array",
          items: {
            type: "object",
            required: ["target", "action"],
            properties: {
              target,
              action: { type: "string", enum: ["press", "fill", "clear", "check", "uncheck", "toggle", "select", "open", "close", "submit", "reset", "focus", "read", "expect"] },
              value: { description: "The text for fill, the option label for select (an array for a multiple select), or the expected value for expect" },
            },
          },
        },
      },
    },
  },
  {
    name: "ui_check",
    description: "Checks the page markup for mistakes, like fields with no label, broken popovertarget ids, and class names that erikt/ui doesn't have. Each issue says how to fix it.",
    inputSchema: { type: "object", properties: { all: { type: "boolean", description: "Include info-level issues" } } },
  },
  {
    name: "ui_history",
    description: "Recent changes on the page, oldest first: what changed, its new value, and whether a person or an agent did it. Also JavaScript errors.",
    inputSchema: { type: "object", properties: { since: { type: "number", description: "Only changes after this timestamp (ms)" } } },
  },
];

const run = {
  ui_snapshot: (input) => snapshot(input),
  ui_act: (input) => act(input.steps ?? input),
  ui_check: (input) => check(input),
  ui_history: (input) => history(input),
};

/** Calls a tool by name, for wiring tools to your own model API */
export const callTool = (name, input = {}) => run[name]?.(input) ?? { error: `Unknown tool ${name}` };

/**
 * Registers the tools with the browser's agent through WebMCP, where the browser has it.
 * allow(step) decides steps on data-agent-confirm elements, like configure({ allow }).
 * Returns a function that unregisters them
 */
export function registerTools({ allow } = {}) {
  if (allow) configure({ allow });
  const context = doc?.modelContext ?? globalThis.navigator?.modelContext;
  const controller = new AbortController();
  if (!context?.registerTool) return () => {};
  for (const tool of tools) {
    const definition = {
      ...tool,
      annotations: { readOnlyHint: tool.name !== "ui_act", untrustedContentHint: true },
      execute: async (input) => {
        try {
          return await callTool(tool.name, input);
        } catch (error) {
          return { error: error.message };
        }
      },
    };
    Promise.resolve(context.registerTool(definition, { signal: controller.signal })).catch(() => {});
  }
  return () => controller.abort();
}

export const help = `eriktUI: read and change this page without clicking.

eriktUI.snapshot({ text?, kind?, within?, hidden? })
  Lists controls with a ref, kind, label, section, value or state, and the actions they take.
eriktUI.act([{ target, action, value? }, ...])
  target: a ref ("e12"), a label ("Email"), "Place > Label", or { selector }.
  actions: press, fill, clear, check, uncheck, toggle, select, open, close, submit, reset, focus, read, expect.
  Stops at the first step that fails, and says why. Hidden targets are revealed first.
eriktUI.check()       Markup mistakes, each with a fix.
eriktUI.history()     Recent changes: what, new value, person or agent. And JavaScript errors.
eriktUI.subscribe(fn) Calls fn on every change.
eriktUI.tools         JSON Schema tool definitions. eriktUI.callTool(name, input) runs one.

Steps on elements inside data-agent-confirm need a person. data-agent-secret fields can be filled, not read.
data-agent-hidden hides an area from agents.`;

/* start ------------------------------------------------------------------ */

if (doc && !globalThis.eriktUI) {
  for (const type of ["input", "change", "toggle", "close", "submit", "click"]) doc.addEventListener(type, onChange, true);
  globalThis.addEventListener("error", (e) => record({ time: Date.now(), event: "error", message: e.message, where: e.filename ? `${e.filename}:${e.lineno}` : undefined, source: "page" }));
  globalThis.addEventListener("unhandledrejection", (e) => record({ time: Date.now(), event: "error", message: String(e.reason?.message ?? e.reason), source: "page" }));
  globalThis.eriktUI = { snapshot, act, check, history, subscribe, configure, describe: (el) => describe(el), labelOf, isAgentAction, tools, callTool, registerTools, help };
}
