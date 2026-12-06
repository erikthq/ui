import { html, raw } from "hono/html";
import { icon } from "../icon";

export function SchemePicker(props?: { mobile: boolean }) {
  return html`
    <fieldset
      class="scheme-picker ${props?.mobile && "mobile-only"}"
      role="group"
      x-data="{ scheme: $persist('system') }"
      x-init="$watch('scheme', () => { if (scheme !== 'system') { document.documentElement.style.colorScheme = scheme; localStorage.setItem('ui-color-scheme', scheme) } else { document.documentElement.style.removeProperty('color-scheme'); localStorage.removeItem('ui-color-scheme') } })"
    >
      <label class="toggle square" aria-label="Light" data-tooltip="bottom">
        <input
          type="radio"
          name="${props?.mobile ? "theme-mobile" : "theme"}"
          value="light"
          :checked="scheme === 'light'"
          @change="scheme = $event.target.value"
        />
        ${raw(icon("sun"))}
      </label>
      <label class="toggle square" aria-label="Dark" data-tooltip="bottom">
        <input
          type="radio"
          name="${props?.mobile ? "theme-mobile" : "theme"}"
          value="dark"
          :checked="scheme === 'dark'"
          @change="scheme = $event.target.value"
        />
        ${raw(icon("moon"))}
      </label>
      <label class="toggle square" aria-label="System" data-tooltip="bottom">
        <input
          type="radio"
          name="${props?.mobile ? "theme-mobile" : "theme"}"
          value="system"
          :checked="scheme === 'system'"
          @change="scheme = 'system'"
        />
        ${raw(icon("device-desktop"))}
      </label>
    </fieldset>
  `;
}
