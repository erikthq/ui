import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { standaloneLink, titleActions } from "../../components/standalone";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "with-label", label: "With label" },
  { id: "variants", label: "Variants" },
];

export async function DateInputPage(path: string) {
  return Layout({
    title: "Date Input",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Date Input</h1>
            ${raw(titleActions(path, "date-input"))}
          </div>
          <p>
            Styled native date and time inputs. Supports
            <code>date</code>, <code>time</code>, <code>datetime-local</code>,
            <code>month</code>, and <code>week</code> types.
          </p>
        </hgroup>

        <h3>Composed of</h3>
        <dl class="composition">
          <dt><a href="${url("/components/text-field")}"><code>Text Field</code></a></dt>
          <dd>The input styling it builds on</dd>
        </dl>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("date-input"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
      </div>
      <div class="example">
        <div class="preview">
          <input type="date" aria-label="Date" />
        </div>
        <div class="code-block">
          ${raw(await highlight(`<input type="date" aria-label="Date" />`))}
        </div>
      </div>

      <div class="prose">
        <h2 id="with-label">With label</h2>
      </div>
      <div class="example">
        <div class="preview">
          <label class="field">
            <span>Date of birth</span>
            <input type="date" />
          </label>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<label class="field">
  <span>Date of birth</span>
  <input type="date" />
</label>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="variants">Variants</h2>
        <p>All date-related input types share the same styling.</p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <input type="time" aria-label="Time" />
          <input type="datetime-local" aria-label="Date and time" />
          <input type="month" aria-label="Month" />
          <input type="week" aria-label="Week" />
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<input type="time" aria-label="Time" />
<input type="datetime-local" aria-label="Date and time" />
<input type="month" aria-label="Month" />
<input type="week" aria-label="Week" />`),
          )}
        </div>
      </div>
    `,
  });
}
