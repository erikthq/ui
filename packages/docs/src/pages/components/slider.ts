import { html, raw } from "hono/html";
import { Layout } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "step", label: "Step" },
  { id: "disabled", label: "Disabled" },
  { id: "api-reference", label: "API reference" },
];

export const api: ApiRow[] = [
  { type: "Disabled", values: ["[disabled]"], description: "Fades the slider and blocks input" },
];

export async function SliderPage(path: string) {
  return Layout({
    title: "Slider",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Slider</h1>
            ${raw(titleActions(path, "slider"))}
          </div>
          <p>
            A range input using <code>&lt;input type="range"&gt;</code>. The
            track fills up to the thumb, with no JavaScript.
          </p>
        </hgroup>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("slider"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
      </div>
      <div class="example">
        <div class="preview" style="width:100%;padding-inline:2rem">
          <input type="range" aria-label="Volume" style="width:100%;" />
        </div>
        <div class="code-block">
          ${raw(await highlight(`<input type="range" aria-label="Volume" />`))}
        </div>
      </div>

      <div class="prose">
        <h2 id="step">Step</h2>
        <p>Use <code>step</code> to snap the thumb to discrete intervals.</p>
      </div>
      <div class="example">
        <div class="preview" style="width:100%;padding-inline:2rem">
          <input
            type="range" aria-label="Volume"
            step="25"
            style="width:100%;"
          />
        </div>
        <div class="code-block">
          ${raw(await highlight(`<input type="range" aria-label="Volume" step="25" />`))}
        </div>
      </div>

      <div class="prose">
        <h2 id="disabled">Disabled</h2>
      </div>
      <div class="example">
        <div class="preview" style="width:100%;padding-inline:2rem">
          <input type="range" aria-label="Volume" style="width:100%;" disabled />
        </div>
        <div class="code-block">
          ${raw(await highlight(`<input type="range" aria-label="Volume" disabled />`))}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
