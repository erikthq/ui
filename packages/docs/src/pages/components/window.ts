import { html, raw } from "hono/html";
import { Layout } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "title", label: "Title" },
  { id: "code", label: "Code" },
  { id: "media", label: "Media" },
  { id: "api-reference", label: "API reference" },
];

export const api: ApiRow[] = [
  { type: "Title", values: ["[data-title]"], description: "Text shown in the title bar" },
  { type: "Dots", values: ["--window-red", "--window-yellow", "--window-green"], description: "Colors of the three dots" },
];

export async function WindowPage(path: string) {
  return Layout({
    title: "Window",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Window</h1>
            ${raw(titleActions(path, "window"))}
          </div>
          <p>
            Window chrome: a title bar with three window dots, like a desktop
            app window. It does not style the content, so you can frame code,
            screenshots or anything else.
          </p>
        </hgroup>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">${raw(await standaloneLink("window"))}</div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
        <p>
          Add <code>class="window"</code> to any element. The bar shows above
          the content. The content keeps its own styles, so add your own
          padding.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <div class="window" style="width:100%;max-width:24rem">
            <p style="padding: var(--ui-spacing-4)">Any content goes here.</p>
          </div>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<div class="window">
  <p style="padding: var(--ui-spacing-4)">Any content goes here.</p>
</div>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="title">Title</h2>
        <p>
          Set <code>data-title</code> to show a title in the bar.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <div class="window" data-title="notes.txt" style="width:100%;max-width:24rem">
            <p style="padding: var(--ui-spacing-4)">Buy milk.</p>
          </div>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<div class="window" data-title="notes.txt">
  <p style="padding: var(--ui-spacing-4)">Buy milk.</p>
</div>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="code">Code</h2>
        <p>
          Put a <code>&lt;pre&gt;</code> inside to show commands or code, like a
          terminal.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <div class="window" data-title="zsh" style="width:100%;max-width:24rem">
            <pre style="padding: var(--ui-spacing-4)"><code>npm install @erikt/ui</code></pre>
          </div>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<div class="window" data-title="zsh">
  <pre style="padding: var(--ui-spacing-4)"><code>npm install @erikt/ui</code></pre>
</div>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="media">Media</h2>
        <p>
          The window adds no padding, so an image fills it from edge to
          edge.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <div class="window" style="width:100%;max-width:24rem">
            <img src="/cover-min.jpg" alt="" style="display:block;width:100%" />
          </div>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<div class="window">
  <img src="screenshot.png" alt="" style="display: block; width: 100%" />
</div>`),
          )}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
