import { html, raw } from "hono/html";
import { Layout, url } from "../../layout";
import { highlight } from "../../highlight";

const cdnUrl = `https://esm.sh/@erikt/ui`;

const toc = [
  { id: "installation", label: "Installation" },
  { id: "docs", label: "Built in docs" },
  { id: "overview", label: "Overview" },
  { id: "ui-not-layout", label: "UI, not layout" },
  { id: "with-tailwind", label: "With Tailwind" },
  { id: "philosophy", label: "Philosophy" },
];

export async function IntroPage(path: string) {
  return Layout({
    title: "Introduction",
    path: "/introduction",
    toc,
    content: html`
      <div class="prose">
        <hgroup>
          <h1>erikt/ui</h1>
          <p>A CSS reset and a small UI library in one stylesheet.</p>
        </hgroup>
        <p>
          erikt/ui is somewhere between a CSS reset and a classless CSS project.
          It styles native HTML elements directly, so plain semantic markup
          looks decent with no extra work. A small set of opt-in class names
          covers the things HTML can't express on its own.
        </p>
        <p>
          The core idea is borrowed from
          <a href="https://picocss.com" target="_blank" rel="noopener"
            >Pico CSS</a
          >. A stylesheet should improve the browser's defaults, not replace
          them. erikt/ui adds more components and a theming layer on top.
        </p>

        <h2 id="installation">Installation</h2>
        <h3>CDN</h3>
        <p>Link the stylesheet from the CDN:</p>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await highlight(`<link rel="stylesheet" href="${cdnUrl}" />`))}
        </div>
      </div>

      <div class="prose">
        <p>You can also download the CSS file and host it yourself:</p>
        <a href="${url("/ui.css")}" download="ui.css" class="button">
          Download ui.css
        </a>
      </div>

      <div class="prose">
        <h3>npm</h3>
        <p>Install the package:</p>
      </div>
      <div class="example">
        <div class="code-block window">
          ${raw(await highlight(`npm install @erikt/ui`, 80, "bash"))}
        </div>
      </div>

      <div class="prose">
        <p>
          With a bundler like Vite, import it by package name from your CSS:
        </p>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(await highlight(`@import "@erikt/ui";`, 80, "css"))}
        </div>
      </div>

      <div class="prose">
        <p>Without a bundler, link the file in <code>node_modules</code>:</p>
      </div>
      <div class="example">
        <div class="code-block">
          ${raw(
            await highlight(
              `<link rel="stylesheet" href="node_modules/@erikt/ui/dist/ui.css" />`,
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <p>
          Or copy it into your public folder, if <code>node_modules</code>
          isn't served.
        </p>
      </div>

      <div class="prose">
        <h3>Theme</h3>
        <p>Optionally change the overall theme:</p>
      </div>

      <div class="example">
        <div class="code-block">
          ${raw(
            await highlight(
              `:root {--ui-primary: light-dark(#111, #fefefe);}`,
              80,
              "css",
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="docs">Built in docs</h2>
        <p>
          When installing through npm, the package ships with a copy of these
          docs, built for the installed version. They work offline and always
          match the version in your project. Start the docs server and open
          <a href="http://localhost:3456" target="_blank" rel="noopener"
            >http://localhost:3456</a
          >:
        </p>
      </div>
      <div class="example">
        <div class="code-block window">
          ${raw(await highlight(`npx @erikt/ui docs`, 80, "bash"))}
        </div>
      </div>

      <div class="prose">
        <h2 id="overview">Overview</h2>
        <p>
          erikt/ui styles native HTML elements directly, no class names
          required.
        </p>
      </div>
      <div class="example">
        <div class="preview">
          <fieldset role="group">
            <input type="text" placeholder="Input" aria-label="Input" style="width:180px" />
            <button>Button</button>
          </fieldset>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(
              '<fieldset role="group"><input type="text" placeholder="Input" aria-label="Input" />\n<button>Button</button></fieldset>',
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="ui-not-layout">UI, not layout</h2>
        <p>
          erikt/ui styles interactive elements (buttons, inputs, popovers) and
          leaves the page layout to you. <code>flex</code> and <code>grid</code>
          are already short to write and easy to read. Wrapping them in classes
          doesn't make them better.
        </p>
        <p>
          There are a <a href="/components/flow">few exceptions</a>. Some
          patterns show up so often that a short class saves real typing.
        </p>
      </div>

      <div class="example">
        <div class="preview">
          <div
            style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:var(--ui-spacing-3);width:100%;max-width:400px;margin:auto"
          >
            <input type="text" placeholder="First name" aria-label="First name" />
            <input type="text" placeholder="Last name" aria-label="Last name" />
            <input type="email" placeholder="Email" aria-label="Email" style="grid-column:1/-1" />
            <button style="grid-column:1/-1;justify-self:end">Submit</button>
          </div>
        </div>
        <div class="code-block">
          ${raw(
            await highlight(`<style>
              form {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(140px,1fr));
                gap: 1rem;

                input[type="email"] {
                  grid-column: 1 / -1;
                }

                button {
                  grid-column: 1 / -1;
                  justify-self: end;
                }
              }
              </style>

              <form>
              <input type="text" placeholder="First name" aria-label="First name" />
              <input type="text" placeholder="Last name" aria-label="Last name" />
              <input type="email" placeholder="Email" aria-label="Email" />
              <button type="submit">Submit</button>
            </form>`),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="with-tailwind">With Tailwind</h2>
        <p>
          erikt/ui and Tailwind get along. erikt/ui handles component styles,
          Tailwind handles layout and one-off utilities. Nothing collides,
          because erikt/ui wraps everything in <code>@layer ui {}</code> and any
          Tailwind utility beats it without the <code>!</code> prefix.
        </p>
        <p>
          Declare the layer order before importing either library. That puts
          Tailwind's reset below erikt/ui and its utilities above:
        </p>
      </div>

      <div class="example">
        <div class="code-block">
          ${raw(
            await highlight(
              `/* main.css */\n@layer theme, base, ui-reset, ui, components, utilities;\n\n@import "https://esm.sh/@erikt/ui";\n@import "tailwindcss";`,
              80,
              "css",
            ),
          )}
        </div>
      </div>

      <div class="prose">
        <h2 id="philosophy">Philosophy</h2>
        <p>
          erikt/ui is also where I try out new CSS. Anchor positioning,
          <code>@starting-style</code>, the Popover API and <code>:has()</code>
          all landed here first. The question I keep poking at is how far CSS
          gets before JavaScript is needed.
        </p>
        <p>
          So it leans on very new browser features and isn't meant for projects
          that need broad support. Treat it as an experiment rather than a
          production toolkit.
        </p>
      </div>
    `,
  });
}
