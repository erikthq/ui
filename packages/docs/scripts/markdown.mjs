// Turns a rendered docs page into Markdown, for agents: the text, the code
// examples and the tables, without the live previews and the site chrome
import { parse } from "../../core/src/html.js";

const SKIP = new Set(["script", "style", "template", "svg", "button", "input", "select", "textarea", "dialog", "nav", "form", "iframe"]);
const BLOCKS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "dl", "table", "pre", "blockquote", "hgroup", "div", "section", "article", "header", "footer", "figure", "details", "main", "aside", "menu", "hr"]);

const squash = (text) => text.replace(/\s+/g, " ");
const cls = (el) => (el.getAttribute?.("class") ?? "").split(/\s+/);

function skip(el) {
  if (SKIP.has(el.localName) || el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true") return true;
  const c = cls(el);
  return c.includes("preview") || c.includes("docs-pager") || c.includes("visually-hidden") || el.hasAttribute("popover");
}

function inline(node, base) {
  if (node.nodeType === 3) return squash(node.data);
  if (node.nodeType !== 1 || skip(node)) return "";
  const inner = () => node.childNodes.map((n) => inline(n, base)).join("");
  switch (node.localName) {
    case "code":
    case "kbd": {
      const text = node.textContent.replace(/\s+/g, " ");
      return text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``;
    }
    case "a": {
      const text = inner().trim();
      const href = node.getAttribute("href");
      if (!text) return "";
      if (!href || href.startsWith("#")) return text;
      return `[${text}](${href.startsWith("/") ? base + href : href})`;
    }
    case "strong":
    case "b":
      return `**${inner().trim()}**`;
    case "em":
    case "i":
      return `_${inner().trim()}_`;
    case "br":
      return "\n";
    case "img":
      return node.getAttribute("alt") ?? "";
    default:
      return inner();
  }
}

const cell = (node, base) => inline(node, base).trim().replace(/\|/g, "\\|").replace(/\n/g, " ");

function blocks(node, base) {
  const out = [];
  let run = "";
  const flush = () => {
    if (run.trim()) out.push(run.trim());
    run = "";
  };

  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      run += squash(child.data);
      continue;
    }
    if (child.nodeType !== 1 || skip(child)) continue;
    const tag = child.localName;
    if (!BLOCKS.has(tag) && !cls(child).includes("code-block")) {
      run += inline(child, base);
      continue;
    }
    flush();

    if (cls(child).includes("code-block")) {
      const pre = find(child, "pre");
      if (pre) out.push("```" + (pre.getAttribute("data-lang") ?? "html") + "\n" + pre.textContent.replace(/\n+$/, "") + "\n```");
      else out.push(...blocks(child, base));
    } else if (cls(child).includes("docs-title")) {
      const h1 = find(child, "h1");
      if (h1) out.push(`# ${inline(h1, base).trim()}`);
    } else if (/^h[1-6]$/.test(tag)) {
      out.push(`${"#".repeat(Number(tag[1]))} ${inline(child, base).trim()}`);
    } else if (tag === "p") {
      const text = inline(child, base).trim();
      if (text) out.push(text);
    } else if (tag === "ul" || tag === "ol" || tag === "menu") {
      const items = child.children.filter((li) => li.localName === "li");
      const lines = items.map((li, i) => `${tag === "ol" ? `${i + 1}.` : "-"} ${blocks(li, base).join(" ").replace(/\n/g, " ")}`).filter((l) => l.trim().length > 2);
      if (lines.length) out.push(lines.join("\n"));
    } else if (tag === "dl") {
      const lines = [];
      for (const item of child.children) {
        if (item.localName === "dt") lines.push(`- **${inline(item, base).trim()}**`);
        else if (item.localName === "dd" && lines.length) lines[lines.length - 1] += `: ${inline(item, base).trim()}`;
      }
      if (lines.length) out.push(lines.join("\n"));
    } else if (tag === "table") {
      const rows = findAll(child, "tr");
      if (!rows.length) continue;
      const head = rows[0].children.map((c) => cell(c, base));
      const body = rows.slice(1).map((r) => `| ${r.children.map((c) => cell(c, base)).join(" | ")} |`);
      out.push([`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...body].join("\n"));
    } else if (tag === "pre") {
      out.push("```\n" + child.textContent.replace(/\n+$/, "") + "\n```");
    } else if (tag === "blockquote") {
      out.push(blocks(child, base).map((b) => b.replace(/^/gm, "> ")).join("\n>\n"));
    } else if (tag === "hr") {
      out.push("---");
    } else {
      out.push(...blocks(child, base));
    }
  }
  flush();
  return out;
}

function find(node, tag) {
  for (const child of node.children ?? []) {
    if (child.localName === tag) return child;
    const found = find(child, tag);
    if (found) return found;
  }
  return null;
}

function findAll(node, tag, out = []) {
  for (const child of node.children ?? []) {
    if (child.localName === tag) out.push(child);
    else findAll(child, tag, out);
  }
  return out;
}

/** Markdown for the <main> of a docs page, or null if it has none */
export function toMarkdown(html, { base, url }) {
  const doc = parse(html);
  const main = findAll(doc, "main")[0];
  if (!main) return null;
  const body = blocks(main, base).join("\n\n");
  return `${body}\n\n---\nSource: ${url}\n`;
}
