import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";
import { apiReference } from "../../components/api-reference";
import { standaloneLink, titleActions } from "../../components/standalone";

const toc = [
  { id: "standalone", label: "Standalone" },
  { id: "default", label: "Default" },
  { id: "length", label: "Length" },
  { id: "placeholder", label: "Placeholder" },
  { id: "in-field", label: "In a field" },
  { id: "disabled", label: "Disabled" },
  { id: "api-reference", label: "API reference" },
];

export async function InputOtpPage(path: string) {
  return Layout({
    title: "Input OTP",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <div class="docs-title">
            <h1>Input OTP</h1>
            ${raw(titleActions(path, "input-otp"))}
          </div>
          <p>
            A one-time passcode input using a single native
            <code>&lt;input&gt;</code>, wrapped in
            <code>&lt;span class="otp"&gt;</code>. A mask cuts it into
            separate rounded boxes.
          </p>
        </hgroup>

        <h3>Composed of</h3>
        <dl class="composition">
          <dt><a href="${url("/components/text-field")}"><code>Text Field</code></a></dt>
          <dd>The input styling it builds on</dd>
        </dl>

        <h3>Works with</h3>
        <dl class="composition">
          <dt><a href="${url("/components/field")}"><code>Field</code></a></dt>
          <dd>Label and hint text</dd>
        </dl>

        <p>
          One real <code>&lt;input&gt;</code> underneath, not six inputs
          stitched together with JavaScript. Paste, backspace, and mobile SMS
          autofill through <code>autocomplete="one-time-code"</code> all work on
          their own, and a screen reader announces one text field.
        </p>
        <p>
          Letter spacing puts each character in its own box, and a mask that
          repeats sideways cuts the input into boxes with gaps. The mask also
          cuts away the normal focus ring, so the wrapper draws a ring around
          each box with a second mask. CSS can't count typed characters, so
          all boxes get the ring together. The text cursor shows which box is
          next. Characters must all have the same width: digits work, and
          letters need a monospace font.
        </p>

        <h2 id="standalone">Standalone</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await standaloneLink("input-otp"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="default">Default</h2>
        <p>
          Set <code>inputmode="numeric"</code>,
          <code>pattern="\\d*"</code>, and <code>maxlength</code> to match
          the number of digits.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <span class="otp">
            <input
              type="text"
              inputmode="numeric"
              pattern="\\d*"
              maxlength="4"
              autocomplete="one-time-code"
              aria-label="One-time passcode"
            />
          </span>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<span class="otp">
  <input
    type="text"
    inputmode="numeric"
    pattern="\\d*"
    maxlength="4"
    autocomplete="one-time-code"
    aria-label="One-time passcode"
  />
</span>`,
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="length">Length</h2>
        <p>
          The number of boxes follows <code>maxlength</code> automatically.
          Override <code>--otp-length</code> on the wrapper directly if you
          ever need to.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <span class="otp">
            <input
              type="text"
              inputmode="numeric"
              pattern="\\d*"
              maxlength="4"
              autocomplete="one-time-code"
              aria-label="One-time passcode"
            />
          </span>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<span class="otp">
  <input
    type="text"
    inputmode="numeric"
    pattern="\\d*"
    maxlength="4"
    autocomplete="one-time-code"
    aria-label="One-time passcode"
  />
</span>`,
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="placeholder">Placeholder</h2>
        <p>
          A <code>placeholder</code> gets the same letter spacing, so it
          fills the boxes too. Use digits, like <code>000000</code>. Dots and
          dashes have a different width and drift out of their boxes.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <span class="otp">
            <input
              type="text"
              inputmode="numeric"
              pattern="\\d*"
              maxlength="6"
              autocomplete="one-time-code"
              placeholder="000000"
              aria-label="One-time passcode"
            />
          </span>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<span class="otp">
  <input
    type="text"
    inputmode="numeric"
    pattern="\\d*"
    maxlength="6"
    autocomplete="one-time-code"
    placeholder="000000"
    aria-label="One-time passcode"
  />
</span>`,
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="in-field">In a field</h2>
        <p>Drop it inside a Field for a visible label and hint text.</p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <label class="field">
            <span>Enter PIN</span>
            <span class="otp">
              <input
                type="text"
                inputmode="numeric"
                pattern="\\d*"
                maxlength="4"
                autocomplete="one-time-code"
              />
            </span>
            <small>We sent a 4-digit code to your phone.</small>
          </label>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<label class="field">
  <span>Enter PIN</span>
  <span class="otp">
    <input
      type="text"
      inputmode="numeric"
      pattern="\\d*"
      maxlength="4"
      autocomplete="one-time-code"
    />
  </span>
  <small>We sent a 4-digit code to your phone.</small>
</label>`,
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="disabled">Disabled</h2>
      </div>
      <div class="example">
        <div class="preview">
          <span class="otp">
            <input
              type="text"
              inputmode="numeric"
              pattern="\\d*"
              maxlength="6"
              value="248"
              disabled
              aria-label="One-time passcode"
            />
          </span>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `<span class="otp">
  <input type="text" inputmode="numeric" pattern="\\d*" maxlength="6" disabled />
</span>`,
            ),
          )}
        </div>
      </div>

      ${apiReference([
        { type: "Length", values: ["[maxlength]"], description: "Sets the number of boxes, from 1 to 10" },
        { type: "Box count", values: ["--otp-length: 6"], description: "Overrides the number of boxes" },
        { type: "Box size", values: ["--otp-cell-size: 2.75rem"], description: "Width and height of each box" },
        { type: "Gap", values: ["--otp-gap: var(--ui-spacing-2)"], description: "Space between the boxes" },
        { type: "Corners", values: ["--otp-radius: var(--ui-rounded-2)"], description: "Corner radius of each box" },
        { type: "Focus ring", values: ["--otp-ring: 2px"], description: "Width of the ring around each box on focus" },
        { type: "Disabled", values: ["[disabled]"], description: "Fades the input" },
      ])}
    `,
  });
}
