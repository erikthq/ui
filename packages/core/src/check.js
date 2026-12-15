// Checks HTML that uses @erikt/ui for mistakes: missing names, broken id
// references, classes the library doesn't have, and class names from other
// frameworks. Runs on the live DOM in a browser, and on the tree from html.js
// in Node (`npx @erikt/ui check`). No dependencies.

/** Every rule, with its default severity. error: broken. warning: likely wrong. info: worth a look */
export const rules = {
  "duplicate-id": { severity: "error", description: "Two elements share an id, so references to it are ambiguous" },
  "missing-target": { severity: "error", description: "An attribute like for, popovertarget or aria-controls points to an id that is not on the page" },
  "control-name": { severity: "error", description: "A form control has no label, so people using screen readers and agents can't tell what it is" },
  "button-name": { severity: "error", description: "A button or link has no text, aria-label or title" },
  "img-alt": { severity: "error", description: "An image has no alt attribute. Use alt=\"\" for decorative images" },
  "nested-interactive": { severity: "error", description: "A button or link sits inside another button or link" },
  "tooltip-label": { severity: "error", description: "data-tooltip shows the element's aria-label, so it needs one" },
  "combobox-structure": { severity: "error", description: ".combobox needs an <input> and a [popover] as direct children" },
  "list-children": { severity: "warning", description: "<ul>, <ol> and <menu> may only have <li> children" },
  "class-element": { severity: "warning", description: "A class is on an element the library doesn't style it on" },
  "attribute-value": { severity: "warning", description: "A data-* attribute has a value the library doesn't style" },
  "foreign-class": { severity: "warning", description: "A class name from another framework, like Bootstrap. erikt/ui does it another way" },
  "inline-color": { severity: "warning", description: "An inline style sets a raw color. Use a token like var(--ui-primary)" },
  "important": { severity: "warning", description: "!important is not needed. erikt/ui is in @layer ui, so any unlayered rule wins" },
  "agent-confirm": { severity: "warning", description: "data-agent-confirm needs a sentence that says what the action does" },
  "focusgroup-token": { severity: "warning", description: "focusgroup needs a behavior first: toolbar, tablist, radiogroup, listbox, menu, menubar, or none" },
  "unknown-class": { severity: "info", description: "A class that is one letter off from a library class" },
  "button-type": { severity: "info", description: "A button in a form with no type is a submit button" },
  "popover-id": { severity: "info", description: "A popover with no id can't be opened by popovertarget" },
  "stylesheet": { severity: "info", description: "A full HTML page with no erikt/ui stylesheet" },
  "color-literal": { severity: "warning", description: "A raw color in CSS. Use a token like var(--ui-neutral-500)" },
  "color-scheme-media": { severity: "info", description: "Dark mode is automatic. Color overrides in prefers-color-scheme are rarely needed" },
};

const REFERENCE_ATTRIBUTES = ["for", "popovertarget", "commandfor", "interestfor", "list", "form", "aria-controls", "aria-labelledby", "aria-describedby", "aria-owns", "aria-activedescendant"];
const LABELABLE = new Set(["input", "select", "textarea", "meter", "progress", "output"]);
const NO_NAME_INPUTS = new Set(["hidden", "submit", "reset", "button", "image"]);
const INTERACTIVE = new Set(["a", "button", "select", "textarea", "input", "details", "summary"]);
const FOCUSGROUP_BEHAVIORS = new Set(["toolbar", "tablist", "radiogroup", "listbox", "menu", "menubar", "none"]);
const COLOR = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/i;
const COLOR_PROPERTIES = /^(?:color|background(?:-color)?|border(?:-[a-z]+)*-color|border(?:-(?:top|right|bottom|left|block|inline))?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|caret-color|accent-color|text-decoration-color)$/;

// Class names other frameworks use, and what to write instead
const FOREIGN = [
  [/^btn$/, "Use <button>, or <a class=\"button\"> for a link. Buttons need no class"],
  [/^btn-(primary|default|solid)$/, "A <button> with no class is already the primary button. Remove the class"],
  [/^btn-secondary$/, "Use class=\"secondary\""],
  [/^btn-outline/, "Use class=\"outlined\""],
  [/^btn-(danger|error|destructive)$/, "Use class=\"destructive\""],
  [/^btn-(ghost|text|light)$/, "Use class=\"ghost\""],
  [/^btn-link$/, "Use class=\"link\""],
  [/^btn-(xs|sm|small|md|lg|large|block)$/, "Buttons come in one size. Use layout CSS for width"],
  [/^(btn-icon|icon-btn|icon-button)$/, "Use class=\"square\" and an aria-label"],
  [/^(form-control|form-input|form-select|input-field|text-input)$/, "Inputs need no class. Put the input in <label class=\"field\">"],
  [/^(form-group|form-field|form-item|input-group|form-row)$/, "Use <label class=\"field\"> with a <span> for the label text"],
  [/^form-label$/, "Use a <span> as the first child of label.field"],
  [/^(form-text|help-text|form-hint)$/, "Use <small> inside label.field"],
  [/^(invalid-feedback|error-message|form-error)$/, "Use <small data-error=\"required|invalid|range\"> inside label.field"],
  [/^(card-header|card-title)$/, "Use <header> as a direct child of article.card"],
  [/^(card-body|card-content|card-text)$/, "Put content straight into article.card. No wrapper is needed"],
  [/^(card-footer|card-actions)$/, "Use <footer> as a direct child of article.card"],
  [/^(modal|modal-dialog|modal-content|modal-box)$/, "Use <dialog closedby=\"any\"> with an <article class=\"card\"> inside"],
  [/^(modal-header|modal-body|modal-footer)$/, "Use <header>, content and <footer> inside the dialog's article.card"],
  [/^(dropdown-menu|dropdown-content|dropdown-item)$/, "Use a [popover] with <menu><li><button class=\"ghost\">"],
  [/^alert-(primary|success|danger|warning|info|error)$/, "Use <article role=\"alert\"> with a color class like destructive or constructive"],
  [/^(badge|label|tag)-(primary|success|danger|warning|info|error|secondary)$/, "Use class=\"badge\" with a color class like constructive or destructive"],
  [/^(danger|error)$/, "Use class=\"destructive\""],
  [/^success$/, "Use class=\"constructive\""],
  [/^outline$/, "Use class=\"outlined\""],
  [/^disabled$/, "Use the disabled attribute, or aria-disabled=\"true\""],
  [/^(active|selected|is-active|current)$/, "Use the state instead: aria-current, aria-pressed, aria-selected or :checked"],
  [/^(tooltip|has-tooltip)$/, "Put data-tooltip and aria-label on the trigger"],
  [/^(spinner|loader|loading-spinner)$/, "Use aria-busy=\"true\" on the element that is loading"],
  [/^(table-striped|striped)$/, "Use class=\"zebra\" on the <table>"],
  [/^(nav-tabs|tab-list)$/, "Use section.tabs, or nav.tab-links for links between pages"],
  [/^(switch-input|toggle-switch|form-switch)$/, "Use <input type=\"checkbox\" class=\"switch\">"],
  [/^(divider)$/, "Use <hr>"],
];

function* walk(root) {
  for (const child of root.children ?? []) {
    yield child;
    if (child.localName === "template" && child.content) yield* walk(child.content);
    yield* walk(child);
  }
}

const dynamic = (el, name) => el.dynamic?.has(name) || /[{}$]/.test(el.getAttribute(name) ?? "");
const classesOf = (el) => (dynamic(el, "class") ? [] : (el.getAttribute("class") ?? "").split(/\s+/).filter(Boolean));
const squash = (text) => (text ?? "").replace(/\s+/g, " ").trim();

// The text a person or screen reader gets from an element's content
function textOf(node) {
  if (node.nodeType === 3) return node.data ?? node.textContent;
  if (node.nodeType !== 1) return "";
  if (node.getAttribute("aria-hidden") === "true" || node.hasAttribute("hidden")) return "";
  if (node.getAttribute("aria-label")) return " " + node.getAttribute("aria-label") + " ";
  if (node.localName === "img") return " " + (node.getAttribute("alt") ?? "") + " ";
  if (node.localName === "svg") {
    const title = [...node.childNodes].find((n) => n.localName === "title");
    return title ? " " + title.textContent + " " : "";
  }
  if (LABELABLE.has(node.localName) || node.localName === "datalist" || node.localName === "template" || node.localName === "script" || node.localName === "style") return "";
  return [...node.childNodes].map(textOf).join("");
}

// The accessible name of an element, close enough for linting
export function nameOf(el, labelsFor, byId) {
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) return squash(labelledby.split(/\s+/).map((id) => (byId.get(id) ? textOf(byId.get(id)) : "")).join(" ")) || (dynamic(el, "aria-labelledby") ? "…" : "");
  const label = el.getAttribute("aria-label");
  if (label != null && (squash(label) || dynamic(el, "aria-label"))) return squash(label) || "…";

  if (LABELABLE.has(el.localName)) {
    const texts = [];
    const id = el.getAttribute("id");
    if (id && labelsFor.has(id)) for (const l of labelsFor.get(id)) texts.push(textOf(l));
    const wrapping = el.parentElement && closest(el.parentElement, "label");
    if (wrapping) texts.push(textOf(wrapping));
    const fromLabel = squash(texts.join(" "));
    if (fromLabel) return fromLabel;
    if (el.localName === "input" && ["submit", "reset", "button"].includes(el.getAttribute("type"))) return el.getAttribute("value") || el.getAttribute("type");
    if (el.localName === "input" && el.getAttribute("type") === "image") return el.getAttribute("alt") ?? "";
    return squash(el.getAttribute("title"));
  }

  if (el.localName === "img") return squash(el.getAttribute("alt"));
  return squash(textOf(el)) || squash(el.getAttribute("title"));
}

function closest(el, tag) {
  for (let node = el; node && node.nodeType === 1; node = node.parentElement) if (node.localName === tag) return node;
  return null;
}

// A short CSS path to the element, for reports from the live DOM
export function pathOf(el) {
  const parts = [];
  for (let node = el; node && node.nodeType === 1 && parts.length < 5; node = node.parentElement) {
    const id = node.getAttribute("id");
    if (id && !/\s/.test(id)) {
      parts.unshift(`#${globalThis.CSS?.escape ? CSS.escape(id) : id}`);
      break;
    }
    let part = node.localName;
    const cls = classesOf(node)[0];
    if (cls) part += `.${cls}`;
    const parent = node.parentElement;
    if (parent) {
      const same = parent.children ? [...parent.children].filter((c) => c.localName === node.localName) : [];
      if (same.length > 1) part += `:nth-of-type(${same.indexOf(node) + 1})`;
    }
    parts.unshift(part);
  }
  return parts.join(" > ");
}

function distance(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return row[b.length];
}

// Merges what every component styles, so a class used by two components counts once
function libraryFacts(manifest) {
  if (!manifest?.components) return null;
  const classes = new Map();
  const attributes = new Map();
  for (const component of Object.values(manifest.components)) {
    for (const [cls, tags] of Object.entries(component.classes ?? {})) {
      if (!classes.has(cls)) classes.set(cls, new Set());
      tags.forEach((t) => classes.get(cls).add(t));
    }
    for (const [attr, values] of Object.entries(component.attributes ?? {})) {
      if (!attributes.has(attr)) attributes.set(attr, new Set());
      values.forEach((v) => attributes.get(attr).add(v));
    }
  }
  return { classes, attributes };
}

/**
 * Checks a document or element. Pass the parsed manifest.json to also check class
 * names and attribute values against the library.
 * Returns issues: { rule, severity, message, fix?, line?, column?, path, element }
 */
export function check(root, { manifest } = {}) {
  const issues = [];
  const all = [...walk(root)];
  const facts = libraryFacts(manifest);
  const byId = new Map();
  const labelsFor = new Map();

  const report = (rule, el, message, fix) => {
    issues.push({
      rule,
      severity: rules[rule].severity,
      message,
      ...(fix && { fix }),
      ...(el?.line && { line: el.line, column: el.column }),
      ...(el && { path: pathOf(el), element: el }),
    });
  };

  for (const el of all) {
    const id = el.getAttribute("id");
    if (id && !dynamic(el, "id")) {
      if (byId.has(id)) report("duplicate-id", el, `The id "${id}" is used more than once`, "Give each element its own id");
      else byId.set(id, el);
    }
    if (el.localName === "label" && el.getAttribute("for")) {
      const target = el.getAttribute("for");
      if (!labelsFor.has(target)) labelsFor.set(target, []);
      labelsFor.get(target).push(el);
    }
  }

  const hasStylesheet = all.some(
    (el) => (el.localName === "link" && /erikt\/ui|ui\.css/.test(el.getAttribute("href") ?? "")) || (el.localName === "style" && /@erikt\/ui|ui\.css/.test(el.textContent)),
  );

  for (const el of all) {
    const tag = el.localName;
    const type = (el.getAttribute("type") ?? "").toLowerCase();

    for (const attr of REFERENCE_ATTRIBUTES) {
      const value = el.getAttribute(attr);
      if (!value || dynamic(el, attr)) continue;
      if (attr === "form" && tag !== "input" && tag !== "button" && tag !== "select" && tag !== "textarea") continue;
      for (const ref of attr.startsWith("aria-") ? value.split(/\s+/) : [value]) {
        if (ref && !byId.has(ref)) report("missing-target", el, `${attr}="${ref}" points to no element`, `Add id="${ref}" to the element it means, or fix the value`);
      }
    }

    if (LABELABLE.has(tag) && tag !== "output" && tag !== "meter" && tag !== "progress" && !(tag === "input" && NO_NAME_INPUTS.has(type))) {
      if (!nameOf(el, labelsFor, byId)) {
        const hint = el.getAttribute("placeholder") ? " A placeholder is not a label." : "";
        report("control-name", el, `<${tag}${type ? ` type="${type}"` : ""}> has no label.${hint}`, 'Wrap it in <label class="field"> with a <span> for the text, or add aria-label');
      }
    }

    const isButton = tag === "button" || (tag === "a" && el.hasAttribute("href")) || el.getAttribute("role") === "button" || tag === "summary";
    // A button inside a customizable <select> is the select's own trigger, named by the select
    if (isButton && !closest(el, "select") && !nameOf(el, labelsFor, byId)) {
      report("button-name", el, `<${tag}> has no text`, "Add visible text, or aria-label for an icon-only control");
    }

    if (tag === "img" && !el.hasAttribute("alt")) report("img-alt", el, "<img> has no alt", 'Describe the image in alt, or use alt="" if it is decorative');

    if ((tag === "a" && el.hasAttribute("href")) || tag === "button") {
      for (let p = el.parentElement; p && p.nodeType === 1; p = p.parentElement) {
        if ((p.localName === "a" && p.hasAttribute("href")) || p.localName === "button") {
          report("nested-interactive", el, `<${tag}> is inside <${p.localName}>`, "Move it out. For a clickable card with a button inside, use class=\"stretch-link\"");
          break;
        }
      }
    }

    if (el.hasAttribute("data-tooltip") && !el.getAttribute("aria-label") && !dynamic(el, "aria-label")) {
      report("tooltip-label", el, "data-tooltip has no aria-label to show", 'Add aria-label="Tooltip text"');
    }

    if ((tag === "ul" || tag === "ol" || tag === "menu") && !el.dynamic?.size) {
      const wrong = el.children ? [...el.children].find((c) => !["li", "script", "template"].includes(c.localName) && !/^[A-Z]/.test(c.localName) && !c.localName.includes("-")) : null;
      if (wrong) report("list-children", wrong, `<${wrong.localName}> is a direct child of <${tag}>`, "Wrap it in <li>");
    }

    if (el.hasAttribute("data-agent-confirm") && !squash(el.getAttribute("data-agent-confirm"))) {
      report("agent-confirm", el, "data-agent-confirm is empty", 'Say what the action does, like data-agent-confirm="Deletes the project and its files"');
    }

    if (el.hasAttribute("focusgroup") && !dynamic(el, "focusgroup")) {
      const first = (el.getAttribute("focusgroup") ?? "").trim().split(/\s+/)[0];
      if (!FOCUSGROUP_BEHAVIORS.has(first)) report("focusgroup-token", el, `focusgroup="${el.getAttribute("focusgroup")}" has no behavior`, 'Start with one of: toolbar, tablist, radiogroup, listbox, menu, menubar, like focusgroup="toolbar"');
    }

    const style = el.getAttribute("style");
    if (style && !dynamic(el, "style")) {
      for (const decl of style.split(";")) {
        const [prop, ...rest] = decl.split(":");
        const name = prop?.trim().toLowerCase();
        const value = rest.join(":");
        if (!name || name.startsWith("--")) continue;
        if (COLOR_PROPERTIES.test(name) && COLOR.test(value)) {
          report("inline-color", el, `style sets ${name} to a raw color`, "Use a token, like var(--ui-primary) or var(--ui-neutral-500), or a variant class");
        }
        if (/!important/.test(value)) report("important", el, `style uses !important on ${name}`, "Remove it. erikt/ui is layered, so plain styles already win");
      }
    }

    // A combobox's popover gets its id from behaviors.js
    if (el.hasAttribute("popover") && !el.getAttribute("id") && !dynamic(el, "id") && !el.parentElement?.classList?.contains("combobox")) {
      report("popover-id", el, "This popover has no id", "Add an id, and popovertarget=\"<id>\" on the button that opens it");
    }

    if (tag === "button" && !el.hasAttribute("type") && !closest(el, "select")) {
      const form = closest(el, "form");
      if (form && form.getAttribute("method") !== "dialog" && [...walk(form)].filter((b) => b.localName === "button").length > 1) {
        report("button-type", el, `"${nameOf(el, labelsFor, byId)}" will submit the form`, 'Add type="button" if it should not submit');
      }
    }

    const classes = classesOf(el);
    if (classes.includes("combobox")) {
      const kids = el.children ? [...el.children] : [];
      if (!kids.some((k) => k.localName === "input") || !kids.some((k) => k.hasAttribute("popover"))) {
        report("combobox-structure", el, ".combobox is missing its <input> or [popover] child", "Use <div class=\"combobox\"><input /><div popover><menu>…</menu></div></div>");
      }
    }

    if (facts) {
      for (const cls of classes) {
        const tags = facts.classes.get(cls);
        if (tags) {
          if (!tags.has("*") && !tags.has(tag)) {
            report("class-element", el, `.${cls} does nothing on <${tag}>`, `Use it on ${[...tags].map((t) => `<${t}>`).join(" or ")}`);
          }
          continue;
        }
        const foreign = FOREIGN.find(([pattern]) => pattern.test(cls));
        if (foreign) {
          report("foreign-class", el, `.${cls} is not an erikt/ui class`, foreign[1]);
          continue;
        }
        if (cls.length >= 5) {
          const near = [...facts.classes.keys()].find((known) => known.length >= 4 && distance(cls, known) === 1);
          if (near) report("unknown-class", el, `.${cls} is not an erikt/ui class`, `Did you mean .${near}?`);
        }
      }

      for (const attr of el.getAttributeNames ? el.getAttributeNames() : []) {
        if (!attr.startsWith("data-") || dynamic(el, attr)) continue;
        const values = facts.attributes.get(attr);
        const value = el.getAttribute(attr);
        if (values && !values.has("*") && value && !values.has(value)) {
          report("attribute-value", el, `${attr}="${value}" is not styled`, `Use one of: ${[...values].map((v) => `"${v}"`).join(", ")}`);
        }
      }
    }
  }

  if (!hasStylesheet && all.some((el) => el.localName === "head")) {
    report("stylesheet", null, "This page loads no erikt/ui stylesheet", '<link rel="stylesheet" href="https://esm.sh/@erikt/ui" />');
  }

  // Raw CSS inside <style>
  for (const el of all) {
    if (el.localName !== "style") continue;
    for (const issue of checkCss(el.textContent)) issues.push({ ...issue, ...(el.line && { line: el.line + issue.line }), path: pathOf(el) });
  }

  return issues;
}

/** Checks a CSS string. Lines are 1-based. Custom property values are not checked, so seed overrides are fine */
export function checkCss(css) {
  const issues = [];
  const lines = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")).split("\n");
  lines.forEach((text, i) => {
    const line = i + 1;
    for (const m of text.matchAll(/(?:^|[;{\s])([a-z-]+)\s*:\s*([^;{}]+)/gi)) {
      const [, prop, value] = m;
      if (prop.startsWith("--")) continue;
      if (COLOR_PROPERTIES.test(prop.toLowerCase()) && COLOR.test(value) && !/^\s*var\(/.test(value)) {
        issues.push({ rule: "color-literal", severity: rules["color-literal"].severity, message: `${prop} uses a raw color`, fix: "Use a token, like var(--ui-neutral-500) or var(--ui-primary)", line });
      }
      if (/!important/.test(value)) issues.push({ rule: "important", severity: rules.important.severity, message: `${prop} uses !important`, fix: "Remove it. erikt/ui is in @layer ui, so plain rules already win", line });
    }
    if (/@media[^{]*prefers-color-scheme/.test(text)) {
      issues.push({ rule: "color-scheme-media", severity: rules["color-scheme-media"].severity, message: "Color overrides for prefers-color-scheme", fix: "The tokens switch with color-scheme already. Use light-dark() in a seed if a color must differ", line });
    }
  });
  return issues;
}
