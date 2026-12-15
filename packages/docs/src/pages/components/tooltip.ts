import { html, raw } from "hono/html";
import { Layout } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";
import { apiReference, type ApiRow } from "../../components/api-reference";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "placement", label: "Placement" },
  { id: "delay", label: "Delay" },
  { id: "api-reference", label: "API reference" },
];

export const api: ApiRow[] = [
  { type: "Placement", values: ['[data-tooltip="top"]', '[data-tooltip="bottom"]', '[data-tooltip="left"]', '[data-tooltip="right"]'], description: "Side the tooltip shows on. Defaults to top" },
  { type: "Delay", values: ["--ui-tooltip-delay"], description: "Time on hover before the tooltip shows. Defaults to 200ms" },
];

export async function TooltipPage(path: string) {
  return Layout({
    title: "Tooltip",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Tooltip</h1>
            ${raw(titleActions(path, "tooltip"))}
          </div>
          <p>
            A tooltip built from the <code>aria-label</code> attribute. Shows
            on hover and on keyboard focus.
          </p>
        </hgroup>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("tooltip"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
        <p>
          Add <code>data-tooltip</code> and <code>aria-label</code> to any
          element. The label is the tooltip text.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <button class="outlined" data-tooltip aria-label="Add to library">Hover or focus</button>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<button data-tooltip aria-label="Add to library">Hover or focus</button>`,
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="placement">Placement</h2>
        <p>
          Set <code>data-tooltip</code> to <code>top</code>,
          <code>bottom</code>, <code>left</code>, or <code>right</code> to
          control which side the tooltip appears on. Defaults to
          <code>top</code>.
        </p>
      </div>
      <div class="example">
        <div class="preview" style="gap:1rem">
          <button class="outlined" aria-label="Top" data-tooltip="top">
            Top
          </button>
          <button class="outlined" aria-label="Bottom" data-tooltip="bottom">
            Bottom
          </button>
          <button class="outlined" aria-label="Left" data-tooltip="left">
            Left
          </button>
          <button class="outlined" aria-label="Right" data-tooltip="right">
            Right
          </button>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<button aria-label="Top" data-tooltip="top">Top</button>
<button aria-label="Bottom" data-tooltip="bottom">Bottom</button>
<button aria-label="Left" data-tooltip="left">Left</button>
<button aria-label="Right" data-tooltip="right">Right</button>`,
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="delay">Delay</h2>
        <p>
          A tooltip shows after the pointer stays on it for 200ms. It shows at
          once on keyboard focus. Set <code>--ui-tooltip-delay</code> to change
          the delay.
        </p>
      </div>
      <div class="example">
        <div class="preview" style="gap:1rem">
          <button class="outlined" data-tooltip aria-label="After 200ms">Default</button>
          <button class="outlined" data-tooltip aria-label="After 600ms" style="--ui-tooltip-delay: 600ms">Slow</button>
          <button class="outlined" data-tooltip aria-label="At once" style="--ui-tooltip-delay: 0ms">No delay</button>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<button data-tooltip aria-label="After 200ms">Default</button>
<button data-tooltip aria-label="After 600ms" style="--ui-tooltip-delay: 600ms">Slow</button>
<button data-tooltip aria-label="At once" style="--ui-tooltip-delay: 0ms">No delay</button>`,
            ),
          )}
        </div>
      </div>

      ${apiReference(api)}
    `,
  });
}
