import { html, raw } from "hono/html";
import { icon } from "../icon";

// The header's color scheme switch. @erikt/ui/behaviors does the work, from
// name="color-scheme". Each picker has its own <form>, since radios with the
// same name are one group per form: the header, the mobile menu and the demo
// on /utilities/color-scheme would otherwise share one checked radio
export function SchemePicker(props?: { mobile: boolean }) {
  const option = (value: string, label: string, iconName: string) => html`
    <label class="toggle square" aria-label="${label}" data-tooltip="bottom">
      <input type="radio" name="color-scheme" value="${value}" />
      ${raw(icon(iconName))}
    </label>
  `;

  return html`
    <form style="display: contents">
      <fieldset
        class="scheme-picker ${props?.mobile ? "mobile-only" : ""}"
        role="group"
        aria-label="Color scheme"
      >
        ${option("light", "Light", "sun")} ${option("dark", "Dark", "moon")}
        ${option("system", "System", "device-desktop")}
      </fieldset>
    </form>
  `;
}
