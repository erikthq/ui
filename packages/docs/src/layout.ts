import { html, raw } from "hono/html";
import type { HtmlEscapedString } from "hono/utils/html";
import { IconsSearchDialog } from "./pages/icons-dialog";
import { SearchDialog } from "./pages/search-dialog";
import { icon } from "./icon";
import { SchemePicker } from "./components/scheme-picker";
// import { ThemePicker } from "./components/theme-picker";
import { SidebarNav } from "./components/sidebar-nav";
import { MobileMenu } from "./components/mobile-menu";
import { TableOfContents } from "./components/table-of-contents";
import copyCode from "./components/copy-code";

const b = (process.env.BASE_URL ?? "/").replace(/\/$/, "");
export const url = (path: string) => b + path;

const siteOrigin = (process.env.SITE_URL ?? "https://ui.erikt.me").replace(
  /\/$/,
  "",
);
export const siteUrl = siteOrigin + b;

type TocItem = { id: string; label: string };

type ViewTransitionProps = {
  // Cross document view transitions: the opt-in has to be render blocking, so
  // it belongs in the head. See head() below.
  viewTransition?: boolean;
  // Element id the first render waits for, so the page is parsed far enough
  // for the transition to capture it.
  expect?: string;
};

type LayoutProps = ViewTransitionProps & {
  title: string;
  path: string;
  description?: string;
  toc?: TocItem[];
  wide?: boolean;
  // Replaces the sidebar nav
  sidebar?: HtmlEscapedString | Promise<HtmlEscapedString>;
  content: HtmlEscapedString | Promise<HtmlEscapedString>;
};

const slug = (p: string) => "/" + p.split("/").pop();

export const sections: { label: string; path: string; description: string }[] =
  [
    {
      label: "Introduction",
      path: "/getting-started/introduction",
      description: "What @erikt/ui is, how to install it, and when to use it.",
    },
    {
      label: "Customization",
      path: "/getting-started/customization",
      description: "Override design tokens to match your brand.",
    },
    {
      label: "Tokens",
      path: "/getting-started/tokens",
      description: "Custom properties for radius and other shared values.",
    },
    {
      label: "Colors",
      path: "/getting-started/colors",
      description: "Color scales, seed colors, and dark mode.",
    },
    {
      label: "Icons",
      path: "/getting-started/icons",
      description: "Use Tabler icons as inline SVGs.",
    },
    {
      label: "Easings",
      path: "/getting-started/easings",
      description: "Curated easing curves for CSS transitions.",
    },
    {
      label: "Shadows",
      path: "/getting-started/shadows",
      description: "Layered shadows that animate from one to another.",
    },
    {
      label: "Skills",
      path: "/getting-started/skills",
      description:
        "Reference guide for AI-assisted development with @erikt/ui.",
    },
    {
      label: "AI Agents",
      path: "/getting-started/agents",
      description:
        "Tools that let agents build, check and operate pages made with @erikt/ui.",
    },
  ];

export const blocks: { label: string; path: string; description: string }[] = [
  {
    label: "Richtext Editor",
    path: "/blocks/richtext-editor",
    description:
      "A full-featured text editor with formatting toolbar and keyboard shortcuts.",
  },
  {
    label: "Signup Form",
    path: "/blocks/signup-form",
    description:
      "A clean authentication form with email, password, and validation states.",
  },
  {
    label: "Sidebar",
    path: "/blocks/sidebar",
    description:
      "An app navigation sidebar with grouped links, expandable sections, and a user menu.",
  },
  {
    label: "Complex Menu",
    path: "/blocks/complex-menu",
    description:
      "A multi-section dropdown with keyboard shortcuts, checkable items, and nested submenus.",
  },
  {
    label: "Admin Dashboard",
    path: "/blocks/admin-dashboard",
    description:
      "A task management dashboard with sidebar navigation, filterable data table, and row actions.",
  },
];

export const utilities: { label: string; path: string; description: string }[] =
  [
    {
      label: "Relative time",
      path: "/utilities/relative-time",
      description:
        'Format a JavaScript date as relative time (e.g. "3 hours ago").',
    },
    {
      label: "Copy to Clipboard",
      path: "/utilities/copy-to-clipboard",
      description:
        "Copy text or an element's content to the clipboard from a CSS selector or a literal string.",
    },
    {
      label: "Behaviors",
      path: "/utilities/behaviors",
      description:
        "One optional script for what HTML can't do yet: arrow keys, comboboxes, shortcuts, color scheme.",
    },
    {
      label: "Focusgroup",
      path: "/utilities/focusgroup",
      description:
        "Arrow keys move focus inside toolbars, tablists, menus and listboxes. A polyfill of the HTML attribute.",
    },
    {
      label: "Keyboard Shortcuts",
      path: "/utilities/keyboard-shortcuts",
      description:
        "aria-keyshortcuts on a button or field makes the shortcut press or focus it.",
    },
    {
      label: "Color Scheme",
      path: "/utilities/color-scheme",
      description:
        "Light, dark and system switch from radios or a select, and the choice is remembered.",
    },
    {
      label: "Agent Bridge",
      path: "/utilities/agent-bridge",
      description:
        "Lets an AI agent read and change the page through the DOM, without clicking.",
    },
  ];

// What @erikt/ui/behaviors turns on, and the attribute or selector that does it
export const behaviors: {
  name: string;
  selector: string;
  description: string;
  path: string;
}[] = [
  {
    name: "focusgroup",
    selector: "[focusgroup]",
    description:
      "Arrow keys, Home and End move focus between the items, with one Tab stop. Polyfills the HTML attribute",
    path: "/utilities/focusgroup",
  },
  {
    name: "typeahead",
    selector: '[focusgroup~="menu"], [focusgroup~="menubar"], [focusgroup~="listbox"]',
    description: "Typing letters moves focus to the item that starts with them",
    path: "/utilities/focusgroup#typeahead",
  },
  {
    name: "combobox",
    selector: ".combobox",
    description:
      "Opens on focus, filters as you type, arrow keys and Enter pick an option. Sets the ARIA and the anchor",
    path: "/components/combobox",
  },
  {
    name: "combobox-list",
    selector: 'role="combobox" aria-controls',
    description:
      "On an input that names a listbox always on screen, like a search dialog's results. Arrow keys, Enter and the mouse move one highlight while focus stays in the input",
    path: "/components/combobox#always-visible-list",
  },
  {
    name: "keyboard-shortcuts",
    selector: "[aria-keyshortcuts]",
    description:
      "Pressing the shortcut clicks the element, or focuses it if it is a text field",
    path: "/utilities/keyboard-shortcuts",
  },
  {
    name: "color-scheme",
    selector: '[name="color-scheme"]',
    description:
      'Radios or a select with values light, dark and system set the page\'s color-scheme and remember it',
    path: "/utilities/color-scheme",
  },
  {
    name: "indeterminate",
    selector: "input[type=checkbox][data-indeterminate]",
    description: "Starts the checkbox in the indeterminate state",
    path: "/components/checkbox#indeterminate",
  },
];

export const components: {
  label: string;
  path: string;
  description: string;
  badge?: string;
  badgeClass?: string;
}[] = [
  {
    label: "Accordion",
    path: "/components/accordion",
    description: "Collapsible sections for progressive disclosure.",
  },
  {
    label: "Alert",
    path: "/components/alert",
    description: "Contextual message for status, updates, or errors.",
  },
  {
    label: "Avatar",
    path: "/components/avatar",
    description: "User picture, initials, or icon with status indicator.",
  },
  {
    label: "Badge",
    path: "/components/badge",
    description: "Small labels for status, counts, or categories.",
  },
  {
    label: "Breadcrumbs",
    path: "/components/breadcrumbs",
    description: "Shows the current page's position in a hierarchy.",
  },
  {
    label: "Button",
    path: "/components/button",
    description: "Clickable actions with multiple style variants.",
  },
  {
    label: "Button Group",
    path: "/components/button-group",
    description: "Join related buttons into a single connected unit.",
  },
  {
    label: "Card",
    path: "/components/card",
    description: "Contained surface for grouping related content.",
  },
  {
    label: "Carousel",
    path: "/components/carousel",
    description: "Scroll-snap gallery with CSS-generated buttons and dots.",
    badge: "WIP",
  },
  {
    label: "Chat",
    path: "/components/chat",
    description: "Messages in bubbles, grouped by sender.",
    badge: "WIP",
  },
  // {
  //   label: "Chart",
  //   path: "/components/chart",
  //   description: "CSS-only bar chart drawn from a native table.",
  // },
  {
    label: "Checkbox",
    path: "/components/checkbox",
    description: "Toggle boolean form values.",
  },
  {
    label: "Code",
    path: "/components/code",
    description: "Inline and block code formatting.",
  },
  {
    label: "Color Input",
    path: "/components/color-input",
    description: "Native color picker with hex value display.",
  },
  {
    label: "Color Swatch",
    path: "/components/color-swatch",
    description: "Selectable or decorative circular color indicator.",
  },
  {
    label: "Combobox",
    path: "/components/combobox",
    description: "Searchable dropdown with autocomplete suggestions.",
    badge: "WIP",
  },
  {
    label: "Datalist",
    path: "/components/datalist",
    description: "Text input with browser-native autocomplete.",
  },
  {
    label: "Date Input",
    path: "/components/date-input",
    description: "Styled date, time, and datetime-local inputs.",
  },
  {
    label: "Description List",
    path: "/components/description-list",
    description: "Aligned term and value pairs from a native dl.",
  },
  {
    label: "Dialog",
    path: "/components/dialog",
    description: "Modal overlay for focused tasks or confirmations.",
  },
  {
    label: "Drawer",
    path: "/components/drawer",
    description: "Dialog variant that slides in from the edge of the screen.",
  },
  {
    label: "Dropdown",
    path: "/components/dropdown",
    description: "Button-triggered popover for actions or options.",
  },
  {
    label: "Empty State",
    path: "/components/empty",
    description: "Placeholder for empty lists or zero-data views.",
  },
  {
    label: "Expander",
    path: "/components/expander",
    description: "Reveal additional content inline.",
  },
  {
    label: "Field",
    path: "/components/field",
    description: "Labeled input with hint text and validation states.",
  },
  {
    label: "Fieldset",
    path: "/components/fieldset",
    description: "Group related fields under one legend.",
  },
  {
    label: "File Drop",
    path: "/components/file-drop",
    description: "Drag-and-drop file upload zone.",
  },
  {
    label: "Flow",
    path: "/components/flow",
    description: "Helper classes for flex, column, centering, grid and gaps.",
  },
  {
    label: "Focus Group",
    path: "/components/focus-group",
    description: "Arrow-key navigation for custom widget groups.",
  },
  {
    label: "Heading Group",
    path: "/components/heading-group",
    description: "Heading with a subtitle or tagline.",
  },
  {
    label: "Input OTP",
    path: "/components/input-otp",
    description: "One-time passcode input styled as separate boxes.",
  },
  {
    label: "Kbd",
    path: "/components/kbd",
    description: "Keyboard shortcut key labels.",
  },
  {
    label: "Loading",
    path: "/components/loading",
    description: "Animated spinner for async operations.",
  },
  {
    label: "Marquee",
    path: "/components/marquee",
    description: "Infinitely scrolling row of content.",
  },
  {
    label: "Menu",
    path: "/components/menu",
    description: "Vertical list of actions with icons and shortcuts.",
  },
  {
    label: "Meter",
    path: "/components/meter",
    description: "A value inside a known range, with good and bad states.",
  },
  {
    label: "Number Field",
    path: "/components/number-field",
    description: "Native number input with unit suffix support.",
  },
  {
    label: "Pagination",
    path: "/components/pagination",
    description: "Page navigation with numbered controls.",
  },
  {
    label: "Popover",
    path: "/components/popover",
    description: "Floating panel anchored to a trigger element.",
  },
  {
    label: "Progress",
    path: "/components/progress",
    description: "Linear indicator for task or upload progress.",
  },
  {
    label: "Prose",
    path: "/components/prose",
    description: "Typography styles for long-form content.",
  },
  {
    label: "Radio",
    path: "/components/radio",
    description: "Select one value from a set of options.",
  },
  {
    label: "Radio Group",
    path: "/components/radio-group",
    description: "Styled radio buttons with group semantics.",
  },
  {
    label: "Select",
    path: "/components/select",
    description: "Native select element with custom styling.",
  },
  {
    label: "Separator",
    path: "/components/separator",
    description: "Horizontal rule to divide content sections.",
  },
  {
    label: "Shimmer",
    path: "/components/shimmer",
    description: "Animated light that sweeps across text.",
  },
  {
    label: "Skeleton",
    path: "/components/skeleton",
    description: "Shimmering placeholder for loading content.",
  },
  {
    label: "Slider",
    path: "/components/slider",
    description: "Range input for selecting a numeric value.",
  },
  {
    label: "Stretch Link",
    path: "/components/stretch-link",
    description: "Makes a whole card or row clickable through one link.",
  },
  {
    label: "Submenu",
    path: "/components/submenu",
    description: "Nested popover menus for hierarchical navigation.",
  },
  {
    label: "Switch",
    path: "/components/switch",
    description: "Toggle switch for on/off settings.",
  },
  {
    label: "Table",
    path: "/components/table",
    description: "Structured data in rows and columns.",
  },
  {
    label: "Tab Links",
    path: "/components/tab-links",
    description:
      "Tab bar built from links, with a highlight that animates between pages.",
  },
  {
    label: "Tabs",
    path: "/components/tabs",
    description: "Panel navigation using accessible tab controls.",
  },
  {
    label: "Tag Group",
    path: "/components/tag-group",
    description: "Selectable tags built from badges and checkboxes or radios.",
  },
  {
    label: "Text",
    path: "/components/text",
    description: "Helper classes for text sizes, from xs to 9xl.",
  },
  {
    label: "Text Field",
    path: "/components/text-field",
    description: "Single-line input with prefix and suffix slots.",
  },
  {
    label: "Textarea",
    path: "/components/textarea",
    description: "Multi-line text input.",
  },
  {
    label: "Timeline",
    path: "/components/timeline",
    description: "Vertical track of events built from an ordered list.",
  },
  {
    label: "Toast",
    path: "/components/toast",
    description: "Top-layer notification popover with configurable placement.",
  },
  {
    label: "Toggle",
    path: "/components/toggle",
    description: "Pressable button that stays active or inactive.",
  },
  {
    label: "Toggle Group",
    path: "/components/toggle-group",
    description: "Select one or multiple from a group of toggles.",
  },
  {
    label: "Tooltip",
    path: "/components/tooltip",
    description: "Contextual label shown on hover or focus.",
  },
  {
    label: "Tree View",
    path: "/components/tree-view",
    description: "Nested file or folder hierarchy with disclosures.",
  },
  {
    label: "Window",
    path: "/components/window",
    description: "Box with a title bar and window dots, for code or screenshots.",
  },
];

const pageDescriptions: Record<string, string> = {
  "/": "The CSS design system that lives in one <link> tag. Drop in a single stylesheet and get a full component library, theming, and dark mode — no build step required.",
  "/components":
    "Every component in @erikt/ui, with links to examples and API reference.",
  "/blocks":
    "Ready-to-use UI blocks built with @erikt/ui. Copy-paste layouts for authentication, dashboards, navigation, and more.",
  "/typography": "Typography scale and text utility styles in @erikt/ui.",
  ...Object.fromEntries(sections.map((s) => [s.path, s.description])),
  ...Object.fromEntries(components.map((c) => [c.path, c.description])),
  ...Object.fromEntries(utilities.map((u) => [u.path, u.description])),
  ...Object.fromEntries(blocks.map((bl) => [bl.path, bl.description])),
};

const COVER_IMAGE = `${siteUrl}/cover-min.jpg`;
const FALLBACK_DESC =
  "The CSS design system that lives in one <link> tag. No build step, no class soup — just HTML and one stylesheet.";

function head(
  title: string,
  path: string,
  descriptionOverride?: string,
  { viewTransition, expect }: ViewTransitionProps = {},
) {
  const description =
    descriptionOverride ?? pageDescriptions[path] ?? FALLBACK_DESC;
  const canonicalUrl = `${siteUrl}${path === "/" ? "" : path}`;
  const pageTitle = `${title} – erikt/ui`;
  const isHome = path === "/";

  const jsonLd = isHome
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            name: "@erikt/ui",
            url: siteUrl,
            description,
            author: { "@type": "Person", name: "Erik Thalén" },
          },
          {
            "@type": "SoftwareApplication",
            name: "@erikt/ui",
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web",
            url: siteUrl,
            description,
            license: "https://opensource.org/licenses/MIT",
          },
        ],
      }
    : {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        name: title,
        description,
        url: canonicalUrl,
        isPartOf: { "@type": "WebSite", name: "@erikt/ui", url: siteUrl },
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "@erikt/ui",
              item: siteUrl,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: title,
              item: canonicalUrl,
            },
          ],
        },
      };

  return html`
    <script src="${b}/js/critical.js"></script>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${pageTitle}</title>
    <meta name="description" content="${description}" />
    <meta name="author" content="Erik Thalén" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${canonicalUrl}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="erikt/ui" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:title" content="${pageTitle}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${COVER_IMAGE}" />
    <meta property="og:image:width" content="1456" />
    <meta property="og:image:height" content="816" />
    <meta property="og:image:alt" content="erikt/ui component library demo" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${pageTitle}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${COVER_IMAGE}" />

    <script type="application/ld+json">
      ${raw(JSON.stringify(jsonLd))}
    </script>

    <link
      rel="icon"
      href="data:image/svg+xml,<svg width='512' height='512' viewBox='0 0 512 512' fill='none' xmlns='http://www.w3.org/2000/svg'><rect width='512' height='512' rx='80' fill='%23FFFFFF'/><path d='M260.215 378.287C257.518 378.287 256.169 376.932 256.169 374.22L256.169 332.09C256.169 330.029 256.709 328.403 257.787 327.21L281.74 303.135C283.034 301.942 283.682 300.207 283.682 297.93L283.682 138.354C283.682 135.643 285.031 134.287 287.728 134.287L347.123 134.287C349.82 134.287 351.169 135.643 351.169 138.354L351.169 336.97C351.169 337.946 351.061 338.868 350.845 339.735C350.63 340.494 350.09 341.308 349.227 342.175L315.726 375.847C314.108 377.474 312.489 378.287 310.871 378.287L260.215 378.287Z' fill='black'/><path d='M252.08 134.287C254.806 134.287 256.169 135.643 256.169 138.354L256.169 180.485C256.169 182.545 255.624 184.172 254.534 185.364L230.329 209.439C229.021 210.632 228.367 212.367 228.367 214.645L228.367 374.22C228.367 376.932 227.004 378.287 224.278 378.287L164.258 378.287C161.532 378.287 160.169 376.932 160.169 374.22L160.169 175.605C160.169 174.629 160.278 173.707 160.496 172.839C160.714 172.08 161.259 171.267 162.132 170.399L195.985 136.727C197.621 135.1 199.256 134.287 200.891 134.287L252.08 134.287Z' fill='black'/></svg>"
    />
    <link rel="stylesheet" href="${url("/ui.css")}" />
    <link rel="stylesheet" href="${url("/main.css")}" />

    ${import.meta.env.DEV
      ? raw('<script type="module" src="/@vite/client"></script>')
      : ""}
    <script type="importmap">
      {
        "imports": {
          "alpinejs": "https://esm.sh/alpinejs@3.15.12",
          "@alpinejs/persist": "https://esm.sh/@alpinejs/persist@3.15.12",
          "marked": "https://esm.sh/marked"
        }
      }
    </script>

    <script type="module">
      import Alpine from "alpinejs";
      import persist from "@alpinejs/persist";

      Alpine.plugin(persist);
    </script>

    ${copyCode()}
    <script type="module" src="${url("/behaviors.js")}"></script>
    <script type="module" src="${url("/agent.js")}"></script>
  `;
}

async function fetchStars(): Promise<number | null> {
  try {
    const res = await fetch("https://api.github.com/repos/erikthq/ui");
    const data = (await res.json()) as { stargazers_count?: number };
    return data.stargazers_count ?? null;
  } catch {
    return null;
  }
}

async function header(path: string) {
  const stars = await fetchStars();

  return html`
    <header>
      <a
        href="${url("/")}"
        class="docs-logo"
        aria-label="@erikt/ui docs homepage"
      >
        <svg
          height="24"
          viewBox="0 0 401 512"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M208.831 511.996C203.142 511.996 200.298 509.152 200.298 503.463L200.298 415.058C200.298 410.735 201.436 407.322 203.711 404.819L254.228 354.302C256.959 351.798 258.324 348.158 258.324 343.379L258.324 8.53331C258.324 2.84446 261.169 4.03482e-05 266.857 4.08455e-05L392.126 5.17969e-05C397.815 5.22942e-05 400.659 2.84447 400.659 8.53332L400.659 425.298C400.659 427.346 400.432 429.281 399.976 431.101C399.521 432.694 398.384 434.401 396.563 436.221L325.908 506.877C322.494 510.29 319.081 511.996 315.668 511.996L208.831 511.996Z"
            fill="var(--ui-neutral-1000)"
          />
          <path
            d="M191.828 0.00359467C197.517 0.00359516 200.361 2.84805 200.361 8.5369L200.361 96.9416C200.361 101.265 199.224 104.678 196.948 107.182L146.431 157.698C143.7 160.202 142.335 163.842 142.335 168.621L142.335 503.467C142.335 509.156 139.491 512 133.802 512L8.53331 512C2.84447 512 4.87818e-05 509.156 4.92792e-05 503.467L8.57139e-05 86.7017C8.5893e-05 84.6537 0.227637 82.7195 0.682739 80.899C1.13784 79.3062 2.27561 77.5995 4.09605 75.779L74.7516 5.12354C78.1649 1.71023 81.5782 0.00358503 84.9915 0.00358533L191.828 0.00359467Z"
            fill="var(--ui-neutral-1000)"
          />
        </svg>
      </a>

      <nav>
        <a
          href="${url("/getting-started/introduction")}"
          class="button ghost docs-nav-link"
          ${sections.some((s) => slug(s.path) === slug(path))
            ? html`aria-current="page"`
            : ""}
        >
          ${raw(icon("book"))} Getting started
        </a>
        <a
          href="${url("/components")}"
          class="button ghost docs-nav-link"
          ${path === "/components" || path.startsWith("/components/")
            ? html`aria-current="page"`
            : ""}
        >
          ${raw(icon("components"))} Components
        </a>
        <!-- <a
          href="{url("/blocks")}"
          class="button ghost docs-nav-link"
          {path === "/blocks" || path.startsWith("/blocks/")
            ? 'aria-current="page"'
            : ""}
        >
          {raw(icon("layout"))} Blocks
        </a> -->
        <a
          href="${url("/create")}"
          class="button ghost docs-nav-link"
          ${path === "/create" ? html`aria-current="page"` : ""}
        >
          ${raw(icon("wand"))} Create
        </a>
        <button
          class="ghost docs-nav-link"
          onclick="document.getElementById('icons-dialog').showModal()"
        >
          ${raw(icon("icons"))} Icons
        </button>

        ${MobileMenu(path)}
      </nav>

      <div class="site-header-actions flex gap-4" style="margin-left: auto;">
        <button
          class="search-field outlined"
          style="min-width: 150px"
          onclick="document.getElementById('search-dialog').showModal()"
        >
          ${raw(icon("search"))} Search

          <kbd>⌘F</kbd>
        </button>

        ${SchemePicker()}

        <!-- {ThemePicker()} -->

        <a
          id="github-link"
          href="https://github.com/erikthq/ui"
          target="_blank"
          rel="noopener"
          class="button secondary ${stars === null ? "square" : ""}"
          aria-label="GitHub"
          data-tooltip="bottom"
        >
          ${raw(icon("brand-github"))}
          <small id="github-stars" ${stars === null ? " hidden" : ""}>
            ${stars ?? ""}
          </small>
        </a>

        <!-- Says what it copies, then what to do with it. Each text swaps in
             with a view transition, styled in main.css and site-header.css -->
        <copy-to-clipboard
          class="header-copy-button"
          value='<link rel="stylesheet" href="https://esm.sh/@erikt/ui" />'
          x-data="{ copied: false, timer: null }"
          @clipboard-copy="
            clearTimeout(timer);
            if (!copied) document.startViewTransition({ update: async () => { copied = true; await $nextTick() }, types: ['copy-header'] });
            timer = setTimeout(() => document.startViewTransition({ update: async () => { copied = false; await $nextTick() }, types: ['copy-header'] }), 2000)
          "
        >
          <button class="shadow-shiny-3" aria-live="polite">
            <span data-text-pre :hidden="!copied" x-cloak>
              <span>Copied <code>&lt;link&gt;</code></span>
              ${raw(icon("check"))}
            </span>
            <span data-text-post :hidden="copied">
              <span>Copy tag</span>
              ${raw(icon("code"))}
            </span>
          </button>
        </copy-to-clipboard>
      </div>
    </header>
  `;
}

export function HomeLayout({
  title,
  path,
  description,
  content,
}: Omit<LayoutProps, "toc">) {
  return html`<!doctype html>
    <html lang="en">
      <head>
        ${head(title, path, description)}
      </head>
      <body>
        ${header(path)}
        <main class="home-content">${content}</main>
        ${raw(IconsSearchDialog())} ${raw(SearchDialog())}
      </body>

      <script type="module">
        import Alpine from "alpinejs";

        Alpine.start();
      </script>
    </html>`;
}

// Links to the previous and next component, in the sidebar's order
function Pager(path: string) {
  const index = components.findIndex((c) => c.path === path);
  if (index === -1) return "";

  const prev = components[index - 1];
  const next = components[index + 1];

  return html`
    <nav class="docs-pager" aria-label="Components">
      ${prev
        ? html`<a href="${url(prev.path)}" class="button secondary" rel="prev">
            ${raw(icon("arrow-left"))} ${prev.label}
          </a>`
        : ""}
      ${next
        ? html`<a href="${url(next.path)}" class="button secondary" rel="next">
            ${next.label} ${raw(icon("arrow-right"))}
          </a>`
        : ""}
    </nav>
  `;
}

export function Layout({
  title,
  path,
  description,
  toc,
  wide,
  viewTransition,
  expect,
  sidebar,
  content,
}: LayoutProps) {
  return html`<!doctype html>
    <html lang="en">
      <head>
        ${head(title, path, description, { viewTransition, expect })}
      </head>

      <body>
        ${header(path)}

        <div class="docs-layout${wide ? " docs-layout-wide" : ""}">
          <aside class="docs-sidebar">${sidebar ?? SidebarNav(path)}</aside>
          <script>
            const sidebar = document.querySelector(".docs-sidebar");
            const saved = sessionStorage.getItem("sidebar-scroll");

            sidebar.scrollTop = parseInt(saved ?? 0, 10);

            window.addEventListener("pagehide", function () {
              sessionStorage.setItem("sidebar-scroll", sidebar.scrollTop);
            });
          </script>

          <main class="docs-content">${content} ${Pager(path)}</main>

          ${TableOfContents(toc)}
        </div>
        ${raw(IconsSearchDialog())} ${raw(SearchDialog())}
      </body>

      <script type="module">
        import Alpine from "alpinejs";
        import { chat } from "${b}/js/chat-example.js";

        Alpine.data("chat", chat);

        Alpine.start();
      </script>
    </html>`;
}
