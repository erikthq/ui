import { html, raw } from "hono/html";
import { Layout } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "controls", label: "Other controls" },
  { id: "api-reference", label: "API reference" },
];

export const api: ApiRow[] = [
  { type: "Stretch link", values: [".stretch-link"], description: "Makes the element clickable through the link inside it" },
];

export async function StretchLinkPage(path: string) {
  return Layout({
    title: "Stretch Link",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Stretch Link</h1>
            ${raw(titleActions(path, "stretch-link"))}
          </div>
          <p>
            Makes a whole element clickable through the link inside it. Click
            anywhere on the element to follow the link.
          </p>
        </hgroup>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">${raw(await standaloneLink("stretch-link"))}</div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
        <p>
          Add <code>class="stretch-link"</code> to the element. The link
          inside covers it. Screen readers still read only the link text.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <article class="card stretch-link" style="width:100%;max-width:22rem">
            <hgroup>
              <h3><a href="#default">Getting started</a></h3>
              <p>Install the package and add one stylesheet.</p>
            </hgroup>
          </article>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<article class="card stretch-link">
  <hgroup>
    <h3><a href="/getting-started">Getting started</a></h3>
    <p>Install the package and add one stylesheet.</p>
  </hgroup>
</article>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="controls">Other controls</h2>
        <p>
          Buttons, inputs, selects, text areas, labels and
          <code>&lt;summary&gt;</code> sit above the link, so they still work.
          Use only one link. More links would each cover the whole element.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <article class="card stretch-link" style="width:100%;max-width:22rem;display:flex;align-items:center;gap:1rem">
            <hgroup style="flex:1">
              <h3><a href="#controls">Weekly report</a></h3>
              <p>Updated 2 hours ago</p>
            </hgroup>
            <button class="secondary" onclick="this.textContent = 'Saved'">Save</button>
          </article>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<article class="card stretch-link">
  <hgroup>
    <h3><a href="/reports/weekly">Weekly report</a></h3>
    <p>Updated 2 hours ago</p>
  </hgroup>
  <button>Save</button>
</article>`),
          )}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
