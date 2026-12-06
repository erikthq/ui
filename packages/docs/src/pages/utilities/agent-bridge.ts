import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";

const toc = [
  { id: "install", label: "Install" },
  { id: "try-it", label: "Try it" },
  { id: "snapshot", label: "snapshot" },
  { id: "act", label: "act" },
  { id: "check", label: "check" },
  { id: "history", label: "history" },
  { id: "permissions", label: "Permissions" },
  { id: "tools", label: "Tools and WebMCP" },
];

const DEMO = `<form id="bridge-demo" class="flex-col gap-4" onsubmit="event.preventDefault()">
  <label class="field">
    <span>Project name</span>
    <input name="name" value="Acme" required />
  </label>
  <label class="field">
    <span>Plan</span>
    <select name="plan">
      <option>Free</option>
      <option>Pro</option>
      <option>Team</option>
    </select>
  </label>
  <label class="flex gap-2">
    <input type="checkbox" class="switch" name="emails" />
    Email me about deploys
  </label>
  <div class="flex gap-2">
    <button type="submit">Save</button>
    <button type="button" class="outlined destructive" data-agent-confirm="Deletes the project and all its files">Delete project</button>
  </div>
</form>`;

const SNAPSHOT_RESULT = `{
  "url": "https://example.com/settings",
  "title": "Settings",
  "entries": [
    { "ref": "e1", "kind": "textbox", "label": "Project name", "section": "Project", "value": "Acme", "required": true, "actions": ["fill", "clear"] },
    { "ref": "e2", "kind": "select", "label": "Plan", "section": "Project", "value": "Free",
      "options": [{ "label": "Free", "value": "Free", "selected": true }, { "label": "Pro", "value": "Pro" }, { "label": "Team", "value": "Team" }],
      "actions": ["select"] },
    { "ref": "e3", "kind": "switch", "label": "Email me about deploys", "checked": false, "actions": ["check", "uncheck", "toggle"] },
    { "ref": "e4", "kind": "button", "label": "Save", "submits": "form", "actions": ["press"] },
    { "ref": "e5", "kind": "button", "label": "Delete project", "confirm": "Deletes the project and all its files", "actions": ["press"] }
  ]
}`;

export async function AgentBridgePage(path: string) {
  return Layout({
    title: "Agent Bridge",
    path,
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <h1>Agent Bridge</h1>
          <p>
            Lets an AI agent read and change the page in a few calls, instead of
            taking screenshots and clicking.
          </p>
        </hgroup>

        <p>
          erikt/ui styles native elements, so the page already holds every
          value and state: <code>input.value</code>, <code>checked</code>,
          <code>dialog.open</code>, <code>:popover-open</code>. The bridge reads
          them straight from the DOM. It works on any page that uses native
          elements, in plain HTML, React, Vue or Svelte, with no setup per
          component.
        </p>

        <h2 id="install">Install</h2>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await highlight(`<script type="module" src="https://esm.sh/@erikt/ui/agent"></script>`))}
        </div>
      </div>
      <div class="prose">
        <p>
          Or <code>import "@erikt/ui/agent"</code> in your app. It adds
          <code>window.eriktUI</code>. An agent that can run JavaScript in the
          page, through Playwright, a browser extension or devtools, calls it
          there. <code>eriktUI.help</code> explains the API to an agent that
          finds it on its own.
        </p>

        <h2 id="try-it">Try it</h2>
        <p>
          This page loads the bridge. Run a snapshot, then let the "agent" fill
          the form.
        </p>
      </div>
      <div class="example">
        <div class="preview preview-padded">
          <article class="card" style="width: min(100%, 24rem)">
            <header><strong>Project</strong></header>
            ${raw(DEMO)}
          </article>
          <div class="flex gap-2">
            <button type="button" class="secondary" id="bridge-snapshot">Run snapshot()</button>
            <button type="button" class="secondary" id="bridge-act">Run act()</button>
            <button type="button" class="secondary" id="bridge-delete">Try to delete</button>
          </div>
          <pre id="bridge-output" style="max-height: 20rem; overflow: auto; width: 100%; margin: 0">Results show here</pre>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              `eriktUI.snapshot({ within: "Project" });

await eriktUI.act([
  { target: "Project name", action: "fill", value: "Moonbase" },
  { target: "Plan", action: "select", value: "Pro" },
  { target: "Email me about deploys", action: "check" },
  { target: "Save", action: "press" },
]);`,
              80,
              "js",
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="snapshot">snapshot</h2>
        <p>
          Lists the controls on the page. Each entry has a <code>ref</code>, a
          <code>kind</code>, the <code>label</code> a person would use, the
          <code>section</code> it sits in, its value or state, and the actions
          it takes. Fields that are false or empty are left out, to keep it
          short.
        </p>
      </div>
      <div class="example">
        <div class="code-block">${raw(await highlight(SNAPSHOT_RESULT, 100, "json"))}</div>
      </div>
      <div class="prose">
        <table class="align-left" style="--cols: auto 1fr">
          <thead><tr><th>Option</th><th>What it does</th></tr></thead>
          <tbody>
            <tr><td><code>text</code></td><td>Only entries whose label, section or value contain it</td></tr>
            <tr><td><code>kind</code></td><td>Only these kinds, like <code>"button"</code> or <code>["textbox", "select"]</code></td></tr>
            <tr><td><code>within</code></td><td>A ref or label. Only entries inside that element</td></tr>
            <tr><td><code>hidden</code></td><td>Also list elements in closed dialogs, popovers, details and tabs</td></tr>
            <tr><td><code>limit</code></td><td>The most entries to return. 150 by default</td></tr>
          </tbody>
        </table>
        <p>
          Kinds: <code>textbox</code>, <code>combobox</code>,
          <code>checkbox</code>, <code>switch</code>, <code>radiogroup</code>,
          <code>tabs</code>, <code>select</code>, <code>slider</code>,
          <code>button</code>, <code>link</code>, <code>disclosure</code>,
          <code>dialog</code>, <code>drawer</code>, <code>popover</code>,
          <code>menu</code>, <code>toast</code>, <code>form</code>,
          <code>alert</code>, <code>status</code>, <code>progress</code>,
          <code>meter</code> and <code>file</code>. While a modal dialog is
          open, only what's inside it is listed, as for a person.
        </p>

        <h2 id="act">act</h2>
        <p>
          Runs steps in order and stops at the first that fails, with a reason.
          Put the save last, so it only runs when every change before it took.
          A target is a ref, a label, a label with its place first like
          <code>"Billing &gt; Email"</code>, or <code>{ selector }</code>. An
          agent can plan the steps from the task's words without a snapshot. A
          wrong label fails and lists close matches.
        </p>
        <table class="align-left" style="--cols: auto 1fr">
          <thead><tr><th>Action</th><th>What it does</th></tr></thead>
          <tbody>
            <tr><td><code>press</code></td><td>Clicks a button or link</td></tr>
            <tr><td><code>fill</code>, <code>clear</code></td><td>Sets a text field or slider, with the events a framework listens for</td></tr>
            <tr><td><code>check</code>, <code>uncheck</code>, <code>toggle</code></td><td>Checkboxes and switches</td></tr>
            <tr><td><code>select</code></td><td>Picks an option by its label: selects, radio groups, tabs, toggle groups, comboboxes</td></tr>
            <tr><td><code>open</code>, <code>close</code></td><td>Dialogs, drawers, popovers, menus and details. Uses the trigger when there is one</td></tr>
            <tr><td><code>submit</code>, <code>reset</code></td><td>The form. Submit fails with the invalid fields listed</td></tr>
            <tr><td><code>focus</code>, <code>read</code></td><td>Focuses, or returns the element's text</td></tr>
            <tr><td><code>expect</code></td><td>Fails unless the value or state matches. Changes nothing</td></tr>
          </tbody>
        </table>
        <p>
          A target inside a closed details, tab, popover or dialog is revealed
          first. After each step, the bridge reads the element again. If the
          page rejected the change, like a controlled input that resets, the
          step fails and says so.
        </p>

        <h2 id="check">check</h2>
        <p>
          Runs the same rules as <code>npx @erikt/ui check</code> on the live
          page: fields with no label, broken <code>popovertarget</code> ids,
          classes erikt/ui doesn't have. Each issue has a fix and a ref. See
          <a href="${url("/getting-started/agents")}#check">AI Agents</a> for
          the rules.
        </p>

        <h2 id="history">history</h2>
        <p>
          <code>eriktUI.history()</code> lists the last 100 changes: inputs,
          toggles, dialogs closing, form submits, button presses, and
          JavaScript errors. Each says whether a person or the agent did it. Use
          it to find out what happened before a bug.
          <code>eriktUI.subscribe(fn)</code> calls <code>fn</code> with each
          change as it happens.
        </p>

        <h2 id="permissions">Permissions</h2>
        <p>Three attributes mark what an agent may do:</p>
        <table class="align-left" style="--cols: auto 1fr">
          <thead><tr><th>Attribute</th><th>What it does</th></tr></thead>
          <tbody>
            <tr><td><code>data-agent-confirm="…"</code></td><td>A person must approve actions on the element and everything inside it. Say what the action does</td></tr>
            <tr><td><code>data-agent-secret</code></td><td>The agent may fill the field, but only sees whether it's filled. Passwords, one-time codes and card fields are secret already</td></tr>
            <tr><td><code>data-agent-hidden</code></td><td>The agent can't see or use anything inside, like recovery codes</td></tr>
          </tbody>
        </table>
        <p>
          A step on a <code>data-agent-confirm</code> element fails with "Needs
          a person" unless your app decides it with <code>configure</code>. Each
          step also fires a cancelable <code>agent-action</code> event on its
          element first, so your code can refuse it.
          <code>isAgentAction()</code> is true inside your event listeners while
          an agent's step runs.
        </p>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(
            await highlight(
              `import { configure } from "@erikt/ui/agent";

configure({ allow: (step) => confirm(\`Let the agent: \${step.confirm}?\`) });

document.addEventListener("agent-action", (event) => {
  if (event.target.closest(".billing")) event.preventDefault();
});`,
              80,
              "js",
            ),
          )}
        </div>
      </div>
      <div class="prose">
        <p>
          These are signals for cooperating agents, not security. An agent with
          full access to the browser can click anything. Check permissions on
          the server.
        </p>

        <h2 id="tools">Tools and WebMCP</h2>
        <p>
          <code>tools</code> has JSON Schema definitions of
          <code>ui_snapshot</code>, <code>ui_act</code>, <code>ui_check</code>
          and <code>ui_history</code>, for a model API.
          <code>callTool(name, input)</code> runs one.
          <code>registerTools()</code> gives them to the browser's own agent
          through WebMCP, where the browser supports it.
        </p>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(
            await highlight(
              `import { registerTools } from "@erikt/ui/agent";

const unregister = registerTools({ allow: (step) => confirm(step.confirm) });`,
              80,
              "js",
            ),
          )}
        </div>
      </div>

      <script type="module">
        const output = document.getElementById("bridge-output");
        const show = (value) => (output.textContent = JSON.stringify(value, null, 2));
        document.getElementById("bridge-snapshot").addEventListener("click", () => show(eriktUI.snapshot({ within: { selector: "#bridge-demo" } })));
        document.getElementById("bridge-act").addEventListener("click", async () =>
          show(
            await eriktUI.act([
              { target: "Project name", action: "fill", value: "Moonbase" },
              { target: "Plan", action: "select", value: "Pro" },
              { target: "Email me about deploys", action: "check" },
              { target: "Save", action: "press" },
            ]),
          ),
        );
        document.getElementById("bridge-delete").addEventListener("click", async () => show(await eriktUI.act({ target: "Delete project", action: "press" })));
      </script>
    `,
  });
}
