// A small HTML parser for Node, with no dependencies. It builds a tree with the
// part of the DOM API that check.js reads (localName, getAttribute, children,
// parentElement, textContent), so the same rules run on files and in the browser.
// It is forgiving, not spec-complete: good enough for linting and docs export.

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW = new Set(["script", "style", "textarea", "title"]);

// Opening the key closes an open element of these names first, like a second <li>
const IMPLIED_END = {
  li: ["li"],
  option: ["option"],
  dt: ["dt", "dd"],
  dd: ["dt", "dd"],
  tr: ["tr", "td", "th"],
  td: ["td", "th"],
  th: ["td", "th"],
  p: ["p"],
};

// JSX names for HTML attributes
const ATTRIBUTE_ALIASES = { classname: "class", htmlfor: "for" };

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", hellip: "\u2026", mdash: "\u2014", ndash: "\u2013", copy: "\u00a9" };

export function decode(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === "#") return String.fromCodePoint(code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10));
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

class Node {
  constructor(nodeType, parent) {
    this.nodeType = nodeType;
    this.parentNode = parent;
    this.childNodes = [];
  }

  get parentElement() {
    return this.parentNode?.nodeType === 1 ? this.parentNode : null;
  }

  get textContent() {
    if (this.nodeType === 3) return this.data;
    if (this.nodeType === 8) return "";
    return this.childNodes.map((n) => n.textContent).join("");
  }
}

class Text extends Node {
  constructor(data, parent) {
    super(3, parent);
    this.data = data;
  }
}

class Comment extends Node {
  constructor(data, parent) {
    super(8, parent);
    this.data = data;
  }
}

class Element extends Node {
  constructor(localName, attributes, parent, position) {
    super(1, parent);
    this.localName = localName;
    this.tagName = localName.toUpperCase();
    this.attributes = attributes;
    this.line = position.line;
    this.column = position.column;
  }

  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }

  get id() {
    return this.getAttribute("id") ?? "";
  }

  get classList() {
    const tokens = (this.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
    return { contains: (c) => tokens.includes(c), [Symbol.iterator]: () => tokens[Symbol.iterator]() };
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  getAttributeNames() {
    return [...this.attributes.keys()];
  }

  // Simple selectors only: a tag, a class, an attribute, or a tag with either
  closest(selector) {
    for (let el = this; el; el = el.parentElement) if (matches(el, selector)) return el;
    return null;
  }

  matches(selector) {
    return matches(this, selector);
  }
}

class Document extends Node {
  constructor() {
    super(9, null);
    this.localName = "#document";
  }

  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }
}

function matches(el, selector) {
  return selector.split(",").some((part) => {
    const m = part.trim().match(/^([a-z][\w-]*)?(?:\.([\w-]+))?(?:\[([\w-]+)(?:="([^"]*)")?\])?$/i);
    if (!m) return false;
    const [, tag, cls, attr, value] = m;
    if (tag && el.localName !== tag.toLowerCase()) return false;
    if (cls && !el.classList.contains(cls)) return false;
    if (attr && !el.hasAttribute(attr)) return false;
    if (attr && value != null && el.getAttribute(attr) !== value) return false;
    return true;
  });
}

// Reads one attribute value. Quoted, unquoted, or a {braced} expression (JSX, Svelte)
function readValue(source, i) {
  const quote = source[i];
  if (quote === '"' || quote === "'") {
    const end = source.indexOf(quote, i + 1);
    const stop = end === -1 ? source.length : end;
    return { value: decode(source.slice(i + 1, stop)), end: stop + 1 };
  }
  if (quote === "{") {
    let depth = 0;
    for (let j = i; j < source.length; j++) {
      if (source[j] === "{") depth++;
      else if (source[j] === "}" && --depth === 0) return { value: source.slice(i, j + 1), end: j + 1, dynamic: true };
    }
    return { value: source.slice(i), end: source.length, dynamic: true };
  }
  const m = /^[^\s>]+/.exec(source.slice(i));
  const raw = m ? m[0].replace(/\/$/, "") : "";
  return { value: decode(raw), end: i + raw.length };
}

// Returns the attributes and where the tag ends, or null if this is not a tag
function readTag(source, start) {
  const name = /^<([a-zA-Z][\w:.-]*)/.exec(source.slice(start, start + 200));
  if (!name) return null;
  const attributes = new Map();
  const dynamic = new Set();
  let i = start + name[0].length;
  while (i < source.length) {
    while (/\s/.test(source[i])) i++;
    if (source[i] === ">") return { name: name[1], attributes, dynamic, end: i + 1, selfClosing: false };
    if (source.startsWith("/>", i)) return { name: name[1], attributes, dynamic, end: i + 2, selfClosing: true };
    if (source[i] === "{") {
      // A spread like {...props}: skip it
      i = readValue(source, i).end;
      continue;
    }
    const attr = /^[^\s=>/]+/.exec(source.slice(i));
    if (!attr) {
      i++;
      continue;
    }
    let attrName = attr[0];
    attrName = ATTRIBUTE_ALIASES[attrName.toLowerCase()] ?? (/^[A-Z]/.test(attrName) ? attrName : attrName.toLowerCase());
    i += attr[0].length;
    while (/\s/.test(source[i])) i++;
    if (source[i] === "=") {
      i++;
      while (/\s/.test(source[i])) i++;
      const v = readValue(source, i);
      attributes.set(attrName, v.value);
      if (v.dynamic) dynamic.add(attrName);
      i = v.end;
    } else {
      attributes.set(attrName, "");
    }
  }
  return null;
}

/**
 * Parses an HTML string into a document-like tree.
 * Each element has `line` and `column` (1-based) for its start tag,
 * and `dynamic`, a Set of attribute names whose value is a template expression.
 */
export function parse(source) {
  const lineStarts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === "\n") lineStarts.push(i + 1);
  const position = (offset) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, column: offset - lineStarts[lo] + 1 };
  };

  const doc = new Document();
  const stack = [doc];
  const current = () => stack[stack.length - 1];
  let i = 0;
  let textStart = 0;

  const flushText = (end) => {
    if (end > textStart) current().childNodes.push(new Text(decode(source.slice(textStart, end)), current()));
  };

  while (i < source.length) {
    const lt = source.indexOf("<", i);
    if (lt === -1) break;
    i = lt;

    if (source.startsWith("<!--", i)) {
      flushText(i);
      const end = source.indexOf("-->", i + 4);
      const stop = end === -1 ? source.length : end;
      current().childNodes.push(new Comment(source.slice(i + 4, stop), current()));
      i = textStart = stop + 3;
      continue;
    }

    if (source.startsWith("<!", i) || source.startsWith("<?", i)) {
      flushText(i);
      const end = source.indexOf(">", i);
      i = textStart = end === -1 ? source.length : end + 1;
      continue;
    }

    const close = /^<\/([a-zA-Z][\w:.-]*)\s*>/.exec(source.slice(i, i + 200));
    if (close) {
      flushText(i);
      const name = close[1].toLowerCase();
      const index = stack.findLastIndex((n) => n.localName === name);
      if (index > 0) stack.length = index;
      i = textStart = i + close[0].length;
      continue;
    }

    const tag = readTag(source, i);
    if (!tag) {
      i++;
      continue;
    }

    flushText(i);
    const name = /^[A-Z]/.test(tag.name) ? tag.name : tag.name.toLowerCase();
    const implied = IMPLIED_END[name];
    if (implied && implied.includes(current().localName)) stack.pop();

    const el = new Element(name, tag.attributes, current(), position(i));
    el.dynamic = tag.dynamic;
    current().childNodes.push(el);
    i = textStart = tag.end;

    if (tag.selfClosing || VOID.has(name)) continue;

    if (RAW.has(name)) {
      const end = source.toLowerCase().indexOf(`</${name}`, i);
      const stop = end === -1 ? source.length : end;
      if (stop > i) el.childNodes.push(new Text(name === "textarea" || name === "title" ? decode(source.slice(i, stop)) : source.slice(i, stop), el));
      const gt = source.indexOf(">", stop);
      i = textStart = gt === -1 ? source.length : gt + 1;
      continue;
    }

    stack.push(el);
  }

  flushText(source.length);
  return doc;
}

/** Every element below root, in document order */
export function* elements(root) {
  for (const child of root.children) {
    yield child;
    yield* elements(child);
  }
}
