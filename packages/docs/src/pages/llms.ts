import { sections, components, utilities } from '../layout'

const base = 'https://ui.erikt.me'

// Every link points to the page's Markdown copy, which is smaller for agents to read
const md = (path: string) => `${base}${path}.md`

export function LlmsPage() {
  const lines = [
    `# @erikt/ui`,
    ``,
    `> A minimal CSS design system. One stylesheet that styles native HTML elements: a <button> is already a styled button, a <dialog> is already a modal. No build step, no class names needed for basic use. An optional script adds what HTML can't do yet (arrow keys, comboboxes, shortcuts).`,
    ``,
    `Install: <link rel="stylesheet" href="https://esm.sh/@erikt/ui" />`,
    ``,
    `## For agents`,
    ``,
    `- [All docs in one file](${base}/llms-full.txt)`,
    `- [Manifest](${base}/manifest.json): every component's elements, classes, attribute values, custom properties and API reference, as JSON`,
    `- [AI Agents guide](${md('/getting-started/agents')}): the skill, the manifest, \`npx @erikt/ui check\`, and the agent bridge`,
    `- Offline docs for the installed version: \`npx @erikt/ui info <component>\`, or node_modules/@erikt/ui/dist/docs/**/*.md`,
    `- Skill: node_modules/@erikt/ui/dist/skill/SKILL.md, or \`npx skills add erikthq/ui/packages/skill\``,
    ``,
    `## Guides`,
    ``,
    ...sections.map(s => `- [${s.label}](${md(s.path)}): ${s.description}`),
    ``,
    `## Components`,
    ``,
    ...components.map(c => `- [${c.label}](${md(c.path)})${c.badge ? ` (${c.badge})` : ''}: ${c.description}`),
    ``,
    `## Utilities and behaviors`,
    ``,
    ...utilities.map(u => `- [${u.label}](${md(u.path)}): ${u.description}`),
  ]

  return lines.join('\n')
}
