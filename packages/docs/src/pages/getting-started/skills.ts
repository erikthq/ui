import { html, raw } from 'hono/html'
import { Layout, url } from '../../layout'
import { highlight } from '../../highlight'

export async function SkillsPage(path: string) {
  const pnpmInstall = await highlight(
    "pnpm dlx skills add erikthq/ui/packages/skill",
    80,
    "bash",
  );
  const npmBunInstall = await highlight(
    `npx skills add erikthq/ui/packages/skill
bunx skills add erikthq/ui/packages/skill`,
    80,
    "bash",
  );

  return Layout({
    title: 'Skills',
    path,
    toc: [],
    content: html`
      <div class="prose">
        <hgroup>
          <h1>Skills</h1>
          <p>
            Teach your AI coding agent how to use @erikt/ui with one command.
          </p>
        </hgroup>

        <p>
          @erikt/ui ships a <code>SKILL.md</code> file. It gives agents like
          Claude Code, Cursor, and Windsurf a short reference for every
          component, the theming variables, and the HTML each pattern expects.
        </p>

        <p>Install it into your project using the <code>skills</code> CLI:</p>
      </div>

      <div class="example">
        <div class="code-block window">${raw(pnpmInstall)}</div>
      </div>

      <div class="prose">
        <p>Or with npm / bun:</p>
      </div>

      <div class="example">
        <div class="code-block window">${raw(npmBunInstall)}</div>
      </div>

      <div class="prose">
        <p>
          After that the agent reaches for the right element on its own. You
          don't have to explain the library in every prompt.
        </p>

        <p>
          It is regenerated on every release, so it never drifts from the CSS.
          You can also just read it:
          <a href="https://github.com/erikthq/ui/blob/main/packages/skill/SKILL.md" target="_blank" rel="noopener">SKILL.md on GitHub</a>.
        </p>

        <p>
          The npm package ships a copy for its own version, in
          <code>node_modules/@erikt/ui/dist/skill/SKILL.md</code>. The skill
          also teaches the agent the
          <a href="${url("/getting-started/agents")}">agent tools</a>: offline
          docs, <code>npx @erikt/ui check</code>, and the agent bridge.
        </p>
      </div>
    `,
  })
}
