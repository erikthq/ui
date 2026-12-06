import { createHighlighter } from "shiki";
import { format } from "prettier";
import { HtmlEscapedString } from "hono/utils/html";

const highlighterPromise = createHighlighter({
  themes: ["github-light", "github-dark"],
  langs: ["html", "js", "css", "bash", "json"],
});

export async function highlight(
  code: string | HtmlEscapedString | Promise<HtmlEscapedString>,
  printWidth = 80,
  lang = "html",
): Promise<string> {
  // prettier has no shell-script parser, so bash code is passed through unformatted
  const parser =
    lang === "html" ? "html" : lang === "css" ? "css" : lang === "json" ? "json" : lang === "bash" ? null : "babel";
  const formatted = parser
    ? await format(await code, {
        parser,
        printWidth: printWidth,
        tabWidth: 2,
        // singleAttributePerLine: true
      })
    : await code;

  const highlighter = await highlighterPromise;
  return highlighter.codeToHtml(formatted.trimEnd(), {
    lang,
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
    // Lets the CSS pick the gutter per language (line numbers, or "$" for bash)
    transformers: [
      {
        pre(node) {
          node.properties["data-lang"] = lang;
        },
      },
    ],
  });
}
