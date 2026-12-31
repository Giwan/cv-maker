import { assert } from "./assert.ts";
import {
  PREVIEW_RAIL_DEFAULT_WIDTH_PX,
  PREVIEW_RAIL_WIDE_QUERY,
  PREVIEW_RAIL_WIDTH_PROPERTY,
} from "../src/constants/preview.ts";
import { SHELL_NARROW_QUERY } from "../src/constants/ui.ts";

const CLEARCV_FONT_FILES = [
  "inter-latin-700-normal.woff2",
  "jetbrains-mono-latin-500-normal.woff2",
] as const;

Deno.test("clearcv typography: specified local font files and licences are present", async () => {
  for (const file of CLEARCV_FONT_FILES) {
    const stat = await Deno.stat(`src/ui/fonts/${file}`);
    assert(stat.isFile, `${file} must be a local font asset`);
  }

  const licence = await Deno.readTextFile("src/ui/fonts/OFL.txt");
  assert(licence.includes("The Inter Project Authors"));
  assert(licence.includes("The JetBrains Mono Project Authors"));
});

Deno.test("clearcv typography: app faces and tokens use the specified families", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  for (const file of CLEARCV_FONT_FILES) {
    assert(styles.includes(`url("fonts/${file}")`));
  }

  assert(styles.includes('font-family: "JetBrains Mono"'));
  assert(styles.includes('--font-ui: "Inter"'));
  assert(styles.includes('--font-display: "Inter"'));
  assert(styles.includes('--font-mono: "JetBrains Mono"'));
  assert(styles.includes("font-family: var(--font-mono);"));
  assert(!styles.includes('font-family: "Plus Jakarta Sans"'));
  assert(!styles.includes("ui-monospace"));
  assert(!styles.includes('"SF Mono"'));
  assert(!styles.includes("Menlo"));
});

const CLEARCV_TOKENS = {
  "--primary": "#0052a3",
  "--primary-hover": "#003e7e",
  "--on-primary": "#ffffff",
  "--primary-container": "#e6f0fa",
  "--surface-desk": "#f5f5f7",
  "--surface-panel": "#ffffff",
  "--surface-input": "#e3e3e8",
  "--surface-hover": "#ececee",
  "--surface-subtle":
    "color-mix(in srgb, var(--surface-desk) 60%, transparent)",
  "--preview-chrome-bg": "#323639",
  "--preview-toolbar-bg": "#2a2a2e",
  "--preview-chrome-border": "#45474a",
  "--preview-chrome-text": "#f1f3f4",
  "--preview-chrome-hover": "#3d3e42",
  "--on-surface": "#1d1d1f",
  "--on-surface-secondary": "#4a4a50",
  "--hairline": "#dcdce0",
  "--outline": "#7c7c82",
  "--error": "#b41b1b",
  "--error-container": "#fde8e8",
  "--warning": "#7a4a00",
  "--warning-container":
    "color-mix(in srgb, var(--warning) 8%, var(--surface-panel))",
  "--warning-outline": "color-mix(in srgb, var(--warning) 45%, var(--outline))",
  "--dialog-scrim": "color-mix(in srgb, var(--on-surface) 45%, transparent)",
} as const;

const CLEARCV_CONTRAST_PAIRS = [
  { foreground: "#1D1D1F", background: "#FFFFFF", minimum: 7 },
  { foreground: "#1D1D1F", background: "#F5F5F7", minimum: 7 },
  { foreground: "#4A4A50", background: "#FFFFFF", minimum: 7 },
  { foreground: "#4A4A50", background: "#F5F5F7", minimum: 7 },
  { foreground: "#0052A3", background: "#FFFFFF", minimum: 7 },
  { foreground: "#FFFFFF", background: "#0052A3", minimum: 7 },
  { foreground: "#0052A3", background: "#E6F0FA", minimum: 4.5 },
  { foreground: "#1D1D1F", background: "#ECECEE", minimum: 7 },
  { foreground: "#B41B1B", background: "#FDE8E8", minimum: 4.5 },
  { foreground: "#FFFFFF", background: "#B41B1B", minimum: 4.5 },
  {
    foreground: CLEARCV_TOKENS["--warning"],
    background: mixHex(
      CLEARCV_TOKENS["--warning"],
      CLEARCV_TOKENS["--surface-panel"],
      0.08,
    ),
    minimum: 4.5,
  },
  {
    foreground: mixHex(
      CLEARCV_TOKENS["--warning"],
      CLEARCV_TOKENS["--outline"],
      0.45,
    ),
    background: CLEARCV_TOKENS["--surface-panel"],
    minimum: 3,
  },
  {
    foreground: mixHex(
      CLEARCV_TOKENS["--warning"],
      CLEARCV_TOKENS["--outline"],
      0.45,
    ),
    background: CLEARCV_TOKENS["--surface-desk"],
    minimum: 3,
  },
  { foreground: "#4A4A50", background: "#E3E3E8", minimum: 4.5 },
  { foreground: "#7C7C82", background: "#FFFFFF", minimum: 3 },
  { foreground: "#7C7C82", background: "#F5F5F7", minimum: 3 },
  { foreground: "#7C7C82", background: "#E3E3E8", minimum: 3 },
] as const;

function rgbChannels(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function mixHex(
  foregroundHex: string,
  backgroundHex: string,
  percentage: number,
): string {
  const background = rgbChannels(backgroundHex);
  const channels = rgbChannels(foregroundHex).map((channel, index) =>
    Math.round(channel * percentage + background[index] * (1 - percentage))
  );
  return `#${
    channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")
  }`.toUpperCase();
}

function linearChannel(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const channels = rgbChannels(hex).map((channel) =>
    linearChannel(channel / 255)
  );
  return 0.2126 * channels[0] + 0.7152 * channels[1] +
    0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) /
    (Math.min(first, second) + 0.05);
}

const CLEARCV_GEOMETRY_TOKENS = {
  "--font-size-display": "1.625rem",
  "--font-size-display-mobile": "1.375rem",
  "--font-size-headline-large": "1.375rem",
  "--font-size-headline-medium": "1.125rem",
  "--font-size-title-large": "1.0625rem",
  "--font-size-title-medium": "0.875rem",
  "--font-size-body-large": "0.9375rem",
  "--font-size-body-medium": "0.8125rem",
  "--font-size-body-small": "0.75rem",
  "--font-size-label-large": "0.875rem",
  "--font-size-label-medium": "0.8125rem",
  "--font-size-label-small": "0.75rem",
  "--radius-small": "0.375rem",
  "--radius": "0.5rem",
  "--radius-medium": "0.625rem",
  "--radius-full": "9999px",
  "--measure-sidebar": "15rem",
  "--measure-finish-rail": "18.75rem",
  "--measure-narrow": "36rem",
  "--measure-card-min": "17rem",
  "--measure-dialog": "28rem",
  "--size-brand-tile": "2rem",
  "--size-rail-badge": "1rem",
  "--measure-period-month": "5.5rem",
  "--measure-period-year": "4rem",
  "--size-switch-width": "2.75rem",
  "--size-switch-height": "1.5rem",
  "--size-switch-knob": "1.25rem",
  "--size-switch-border": "1px",
} as const;

function assertTokens(
  styles: string,
  tokens: Record<string, string>,
): void {
  for (const [token, value] of Object.entries(tokens)) {
    assert(styles.includes(`${token}: ${value};`), `${token} must be ${value}`);
  }
}

Deno.test("clearcv geometry: type, shape, and measure tokens match the system", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  assertTokens(styles, CLEARCV_GEOMETRY_TOKENS);
  assert(!styles.includes("--font-size-display-hero:"));
  assert(!styles.includes("--font-size-headline-small:"));
  assert(
    !styles.includes("border-radius: 999px;"),
    "pill radii must use the shared token",
  );
});

Deno.test("clearcv geometry: template and reading measures use named tokens", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  assertTokens(styles, {
    "--measure-template-choices": "32rem",
    "--measure-reading": "56ch",
  });
  assertRuleDeclarations(styles, [
    {
      marker: ".template-choices {",
      declarations: ["max-width: var(--measure-template-choices);"],
    },
    {
      marker: ".start-hero .screen-subtitle {",
      declarations: ["max-width: var(--measure-reading);"],
    },
    {
      marker: ".start-choice__body {",
      declarations: ["max-width: var(--measure-reading);"],
    },
  ]);
  assert(!styles.includes("max-width: 32rem;"));
  assert(!styles.includes("max-width: 56ch;"));
});

Deno.test("clearcv palette: app tokens and contrast meet their intended levels", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  assertTokens(styles, CLEARCV_TOKENS);

  for (const pair of CLEARCV_CONTRAST_PAIRS) {
    const ratio = contrastRatio(pair.foreground, pair.background);
    assert(
      ratio >= pair.minimum,
      `${pair.foreground} on ${pair.background} reached ${ratio.toFixed(2)}:1`,
    );
  }
});

Deno.test("clearcv palette: the approved outline replaces the low-contrast proposal", () => {
  for (const background of ["#F5F5F7", "#E3E3E8"]) {
    assert(contrastRatio("#8E8E93", background) < 3);
    assert(contrastRatio("#7C7C82", background) >= 3);
  }
});

Deno.test("clearcv preview: CSS measures and breakpoints match their constants", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  assert(
    styles.includes(
      `${PREVIEW_RAIL_WIDTH_PROPERTY}: ${PREVIEW_RAIL_DEFAULT_WIDTH_PX}px;`,
    ),
  );
  assert(!styles.includes(`var(${PREVIEW_RAIL_WIDTH_PROPERTY},`));
  assert(styles.includes(`var(${PREVIEW_RAIL_WIDTH_PROPERTY})`));
  assert(styles.includes(`@media ${PREVIEW_RAIL_WIDE_QUERY}`));
  assert(styles.includes(`@media ${SHELL_NARROW_QUERY}`));
});

const CLEARCV_TARGET_MARKERS = [
  'input[type="text"],',
  ".template-choice {",
  ".app-sidebar__close {",
  ".app-sidebar__foot .text-button,",
  "\n.listen-button {",
  ".preview-rail__close {",
  ".editor-step > summary,",
  ".start-back {",
  ".topbar-nav button,",
  ".choice {",
  ".rating-option {",
  ".period-endpoint {",
  ".period-heden {",
  "button.quick-add__suggestion {",
] as const;

function ruleFromMarker(styles: string, marker: string): string {
  const start = styles.indexOf(marker);
  if (start < 0) return "";
  const end = styles.indexOf("}", start);
  if (end < 0) return "";
  return styles.slice(start, end);
}

function assertRuleDeclarations(
  styles: string,
  rules: ReadonlyArray<{
    marker: string;
    declarations: ReadonlyArray<string>;
  }>,
): void {
  for (const { marker, declarations } of rules) {
    const rule = ruleFromMarker(styles, marker);
    for (const declaration of declarations) {
      assert(
        rule.includes(declaration),
        `${marker} must include ${declaration}`,
      );
    }
  }
}

const CLEARCV_MOTION_TOKENS = {
  "--motion-state-duration": "120ms",
  "--motion-state-easing": "ease-out",
  "--motion-enter-duration": "220ms",
  "--motion-exit-duration": "150ms",
  "--motion-enter-easing": "cubic-bezier(0.2, 0, 0, 1)",
  "--motion-exit-easing": "cubic-bezier(0.3, 1, 1, 1)",
} as const;

const CLEARCV_MOTION_RULES = [
  {
    marker: ".topbar-progress__fill {",
    declarations: [
      "transition: transform var(--motion-state-duration) var(--motion-state-easing);",
    ],
  },
  {
    marker: ".check {",
    declarations: [
      "transition: opacity var(--motion-state-duration) var(--motion-state-easing);",
    ],
  },
  {
    marker: ".toast {",
    declarations: [
      "transition-duration: var(--motion-exit-duration);",
      "transition-timing-function: var(--motion-exit-easing);",
    ],
  },
  {
    marker: ".toast--visible {",
    declarations: [
      "transition-duration: var(--motion-enter-duration);",
      "transition-timing-function: var(--motion-enter-easing);",
    ],
  },
  {
    marker: ".preview-rail {",
    declarations: [
      "transition-duration: var(--motion-exit-duration);",
      "transition-timing-function: var(--motion-exit-easing);",
    ],
  },
  {
    marker: ".preview-rail--open {",
    declarations: [
      "transition-duration: var(--motion-enter-duration);",
      "transition-timing-function: var(--motion-enter-easing);",
    ],
  },
  {
    marker: ".app-sidebar {\n    position: fixed;",
    declarations: [
      "transition-duration: var(--motion-exit-duration);",
      "transition-timing-function: var(--motion-exit-easing);",
    ],
  },
  {
    marker: ".app-sidebar--drawer-open {",
    declarations: [
      "transition-duration: var(--motion-enter-duration);",
      "transition-timing-function: var(--motion-enter-easing);",
    ],
  },
  {
    marker: "@media (prefers-reduced-motion: no-preference) {",
    declarations: [
      "dialog.dialog[open],",
      "dialog.dialog[open]::backdrop,",
      ".toast--visible {",
      "animation-name: surface-enter;",
      "animation-duration: var(--motion-enter-duration);",
      "animation-timing-function: var(--motion-enter-easing);",
    ],
  },
  {
    marker: "@media (prefers-reduced-motion: reduce) {",
    declarations: ["transition: none !important;"],
  },
] as const;

Deno.test("clearcv motion: state and surface timing match the system", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  assertTokens(styles, CLEARCV_MOTION_TOKENS);
  assertRuleDeclarations(styles, CLEARCV_MOTION_RULES);
  assert(styles.includes("@keyframes surface-enter"));

  for (
    const legacy of [
      "120ms ease",
      "160ms",
      "180ms",
      "200ms",
      "var(--motion-state-duration) ease-out",
    ]
  ) {
    assert(!styles.includes(legacy), `legacy motion remains: ${legacy}`);
  }
});

Deno.test("clearcv targets: interactive controls keep 44px minimum targets", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  for (const marker of CLEARCV_TARGET_MARKERS) {
    const rule = ruleFromMarker(styles, marker);
    assert(
      rule.includes("min-height: var(--size-touch-target);"),
      `${marker} must have a 44px minimum target`,
    );
  }

  const listenRule = ruleFromMarker(styles, "\n.listen-button {");
  assert(listenRule.includes("min-width: var(--size-touch-target);"));
  const switcherText = ruleFromMarker(styles, "\n.locale-switcher__text {");
  assert(
    switcherText.includes("min-height: var(--size-control-medium);"),
    "segmented items use the 36px design size",
  );
  assert(
    styles.includes("--space-resize-handle-width: var(--size-touch-target);"),
  );
  assert(!styles.includes("@media (pointer: coarse)"));
});

Deno.test("clearcv photo cards: grid and actions respond to available width", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, [
    {
      marker: ".cards {",
      declarations: [
        "grid-template-columns: repeat(",
        "auto-fit,",
        "minmax(min(100%, var(--measure-card-min)), 1fr)",
      ],
    },
    {
      marker: ".card--full {",
      declarations: ["grid-column: 1 / -1;"],
    },
    {
      marker: ".photo {",
      declarations: ["flex-wrap: wrap;"],
    },
    {
      marker: ".photo-actions {",
      declarations: ["flex: 1 1 auto;", "min-width: 0;"],
    },
    {
      marker: ".photo-actions .text-button {",
      declarations: ["max-width: 100%;", "min-width: 0;"],
    },
  ]);
});

Deno.test("clearcv preview resize: the indicator meets the scroll frame edge", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, [
    {
      marker: ".preview-rail__resize {",
      declarations: [
        "z-index: var(--z-preview-actions);",
        "width: var(--space-resize-handle-width);",
        "margin-left: var(--space-resize-handle-offset);",
        "border-right: 2px solid transparent;",
      ],
    },
    {
      marker: ".preview-rail__resize:hover,",
      declarations: ["border-right-color: var(--primary);"],
    },
  ]);
  assert(
    styles.includes(
      "--space-resize-handle-offset: calc(-1 * var(--space-resize-handle-width));",
    ),
  );
});

const CLEARCV_COMPONENT_RULES = [
  {
    marker: ".app-main {",
    declarations: ["background: var(--surface-panel);"],
  },
  {
    marker: "abbr[title] {",
    declarations: ["text-decoration: none;"],
  },
  {
    marker: ".app-topbar__name {",
    declarations: ["white-space: nowrap;"],
  },
  {
    marker: ".app-topbar__storage {",
    declarations: [
      "display: inline-flex;",
      "color: var(--on-surface-secondary);",
      "font-size: var(--font-size-label-small);",
    ],
  },
  {
    marker: ".app-topbar--workspace .app-topbar__status {",
    declarations: ["grid-column: 2;", "padding-inline: var(--space-8);"],
  },
  {
    marker: "button,\n.button,\n.filled-button,\na.text-button {",
    declarations: [
      "min-height: var(--size-touch-target);",
      "border-radius: var(--radius);",
    ],
  },
  {
    marker: "button.text-button,\na.text-button {",
    declarations: ["border: 1px solid var(--outline);"],
  },
  {
    marker: 'input[type="text"],',
    declarations: [
      "background: var(--surface-panel);",
      "border: 1px solid var(--outline);",
      "border-radius: var(--radius-small);",
    ],
  },
  {
    marker: ".filled-button {",
    declarations: ["background: var(--primary);"],
  },
  {
    marker: "button.listen-button {",
    declarations: [
      "border-radius: var(--radius-full);",
      "background: var(--primary-container);",
      "color: var(--primary);",
    ],
  },
  {
    marker: ".locale-switcher {",
    declarations: ["border-radius: var(--radius);"],
  },
  {
    marker: ".locale-switcher__text {",
    declarations: ["border-radius: var(--radius-small);"],
  },
  {
    marker: ".rating-option {",
    declarations: ["border-radius: var(--radius-small);"],
  },
  {
    marker: ".sidebar-shortcuts {",
    declarations: [
      "width: 100%;",
      "justify-content: space-between;",
    ],
  },
  {
    marker: ".sidebar-shortcuts__key {",
    declarations: [
      "padding: var(--space-micro) var(--space-1);",
      "border: 1px solid var(--outline);",
      "border-radius: var(--radius-small);",
      "font-family: var(--font-mono);",
      "font-size: var(--font-size-micro);",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: ".storage-footnote__state {",
    declarations: [
      "display: flex;",
      "align-items: center;",
      "gap: var(--space-2);",
    ],
  },
  {
    marker: ".app-topbar__brand-tile {",
    declarations: [
      "display: inline-flex;",
      "align-items: center;",
      "justify-content: center;",
      "flex: none;",
      "width: var(--size-brand-tile);",
      "height: var(--size-brand-tile);",
      "border-radius: var(--radius);",
      "background: var(--primary);",
      "color: var(--on-primary);",
    ],
  },
  {
    marker: ".locale-switcher-field {",
    declarations: [
      "display: flex;",
      "align-items: center;",
      "gap: var(--space-2);",
    ],
  },
  {
    marker: ".locale-switcher__icon {",
    declarations: [
      "flex: none;",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: ".quick-add {",
    declarations: [
      "display: flex;",
      "flex-wrap: wrap;",
      "gap: var(--space-2);",
    ],
  },
  {
    marker: ".quick-add__label {",
    declarations: [
      "color: var(--on-surface-secondary);",
      "font-size: var(--font-size-label-medium);",
      "font-weight: 500;",
    ],
  },
  {
    marker: "button.quick-add__suggestion {",
    declarations: [
      "border-radius: var(--radius-full);",
      "background: var(--surface-panel);",
      "color: var(--on-surface);",
    ],
  },
  {
    marker: ".textarea-field:has(.quick-add) {",
    declarations: [
      "border: 1px solid var(--outline);",
      "border-radius: var(--radius-small);",
      "background: var(--surface-panel);",
      "overflow: hidden;",
    ],
  },
  {
    marker: ".textarea-field:has(.quick-add) textarea {",
    declarations: [
      "display: block;",
      "margin-top: 0;",
      "border: 0;",
      "border-radius: 0;",
    ],
  },
  {
    marker: ".textarea-field:has(.quick-add):has(textarea:focus-visible) {",
    declarations: [
      "outline: 2px solid var(--primary);",
      "outline-offset: var(--space-micro);",
    ],
  },
  {
    marker: ".textarea-field:has(.quick-add) textarea:focus-visible {",
    declarations: ["outline: none;"],
  },
  {
    marker: ".textarea-field:has(.quick-add) .quick-add {",
    declarations: [
      "margin-top: 0;",
      "padding: var(--space-2) var(--space-3);",
      "border-top: 1px solid var(--hairline);",
      "background: var(--surface-desk);",
    ],
  },
  {
    marker: ".period {",
    declarations: [
      "grid-template-columns: 1fr;",
      "gap: 0;",
      "padding: 0;",
      "border: 1px solid var(--outline);",
      "border-radius: var(--radius);",
    ],
  },
  {
    marker: ".period > * + * {",
    declarations: ["border-top: 1px solid var(--hairline);"],
  },
  {
    marker: ".period-endpoint {",
    declarations: [
      "display: flex;",
      "align-items: center;",
      "justify-content: space-between;",
      "gap: var(--space-3);",
      "min-height: var(--size-touch-target);",
      "padding: var(--space-3) var(--space-4);",
    ],
  },
  {
    marker: ".period-endpoint[hidden] {",
    declarations: ["display: none;"],
  },
  {
    marker: ".period-endpoint .field-label,",
    declarations: [
      "display: inline-flex;",
      "align-items: center;",
      "gap: var(--space-2);",
      "color: var(--on-surface);",
      "font-size: var(--font-size-label-medium);",
      "font-weight: 500;",
    ],
  },
  {
    marker: ".select-control {",
    declarations: [
      "position: relative;",
      "display: block;",
      "margin-top: var(--space-1);",
    ],
  },
  {
    marker: ".select-control select {",
    declarations: [
      "margin-top: 0;",
      "appearance: none;",
      "padding-inline-end: var(--space-7);",
    ],
  },
  {
    marker: ".select-control::after {",
    declarations: [
      'content: "";',
      "position: absolute;",
      "top: 50%;",
      "inset-inline-end: var(--space-3);",
      "width: var(--space-2);",
      "height: var(--space-2);",
      "border-right: 1px solid var(--on-surface-secondary);",
      "border-bottom: 1px solid var(--on-surface-secondary);",
      "transform: translateY(-70%) rotate(45deg);",
      "pointer-events: none;",
    ],
  },
  {
    marker: ".period-endpoint-inputs .select-control {",
    declarations: ["margin-top: 0;"],
  },
  {
    marker: ".period-month {",
    declarations: [
      "flex: none;",
      "width: var(--measure-period-month);",
    ],
  },
  {
    marker: ".period-year {",
    declarations: ["flex: none;", "width: var(--measure-period-year);"],
  },
  {
    marker: ".period-year input {",
    declarations: [
      "font-family: var(--font-mono);",
      "text-align: center;",
    ],
  },
  {
    marker: ".period-heden {",
    declarations: [
      "justify-content: space-between;",
      "min-height: var(--size-touch-target);",
      "padding: var(--space-3) var(--space-4);",
    ],
  },
  {
    marker: ".period-switch {",
    declarations: [
      "width: var(--size-switch-width);",
      "height: var(--size-switch-height);",
      "border: var(--size-switch-border) solid var(--outline);",
      "border-radius: var(--radius-full);",
      "background: var(--surface-input);",
    ],
  },
  {
    marker: ".period-switch::after {",
    declarations: [
      "width: var(--size-switch-knob);",
      "height: var(--size-switch-knob);",
      "background: var(--surface-panel);",
      "transition: transform var(--motion-state-duration) var(--motion-state-easing);",
    ],
  },
  {
    marker: ".period-heden:has(input:checked) .period-switch {",
    declarations: [
      "border-color: var(--primary);",
      "background: var(--primary);",
    ],
  },
  {
    marker: ".period-heden:has(input:checked) .period-switch::after {",
    declarations: [
      "transform: translate(var(--size-switch-travel), -50%);",
    ],
  },
  {
    marker: ".period-heden:has(input:focus-visible) .period-switch {",
    declarations: [
      "outline: 2px solid var(--primary);",
      "outline-offset: var(--space-micro);",
    ],
  },
  {
    marker: "\n.outlined-button {",
    declarations: ["background: var(--surface-panel);"],
  },
  {
    marker: ".preview-rail__size {",
    declarations: [
      "border-radius: var(--radius-small);",
      "background: var(--surface-panel);",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: ".dialog {",
    declarations: ["border: 1px solid var(--hairline);"],
  },
  {
    marker: ".dialog__title {",
    declarations: [
      "font-size: var(--font-size-headline-large);",
      "line-height: 1.27;",
    ],
  },
  {
    marker: ".preview-frame {",
    declarations: [
      "border: 1px solid var(--hairline);",
      "border-radius: var(--radius-medium);",
    ],
  },
  {
    marker: ".preview-rail__stage {",
    declarations: [
      "border: 1px solid var(--hairline);",
      "border-radius: var(--radius-medium);",
    ],
  },
] as const;

Deno.test("clearcv components: shared rules use the specified surfaces and shapes", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, CLEARCV_COMPONENT_RULES);

  assert(!styles.includes(".period-month select"));
  assert(!styles.includes(".period-month::after"));
});

Deno.test("clearcv surfaces: the spec is flat, so no shadows anywhere", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assert(
    !styles.includes("box-shadow"),
    "app styles must not use box-shadow; the spec separates surfaces with borders",
  );
  assert(
    !styles.includes("--shadow-"),
    "shadow tokens must not exist",
  );
});

Deno.test("clearcv date fields: native metrics stay scalable without a fixed height", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertTokens(styles, {
    "--line-height-body": "1.6",
    "--line-height-date-adjustment": "2px",
  });
  assertRuleDeclarations(styles, [
    {
      marker: "\nbody {\n  font-family:",
      declarations: ["line-height: var(--line-height-body);"],
    },
    {
      marker: 'input[type="date"] {',
      declarations: [
        "line-height: calc(var(--line-height-body) * 1em -\n    var(--line-height-date-adjustment));",
      ],
    },
    {
      marker: 'input[type="date"]::-webkit-datetime-edit {',
      declarations: ["padding: 0;"],
    },
  ]);
  assert(
    !ruleFromMarker(styles, 'input[type="date"] {').includes("\n  height:"),
  );
});

const CLEARCV_SCREEN_RULES = [
  {
    marker: ".app-header__row {",
    declarations: ["flex-wrap: wrap;"],
  },
  {
    marker: ".app-header__row .screen-title {",
    declarations: [
      "display: flex;",
      "align-items: center;",
      "gap: var(--space-2);",
    ],
  },
  {
    marker: ".screen-title__icon {",
    declarations: ["flex: none;", "color: var(--primary);"],
  },
  {
    marker: ".app-header__tools {",
    declarations: ["display: flex;", "align-items: center;"],
  },
  {
    marker: ".app-header__tools .listen-button {",
    declarations: ["flex: none;", "margin: 0;"],
  },
  {
    marker: "\n.screen-title {",
    declarations: [
      "font-size: var(--font-size-display);",
      "font-weight: 700;",
      "line-height: 1.25;",
      "letter-spacing: -0.02em;",
    ],
  },
  {
    marker: ".start-hero .screen-title {",
    declarations: ["text-wrap: balance;"],
  },
  {
    marker: ".card-title {",
    declarations: ["font-size: var(--font-size-title-large);"],
  },
  {
    marker: ".step-rail__caption {",
    declarations: [
      "margin: 0 0 var(--space-2);",
      "padding: 0 var(--space-6);",
      "color: var(--on-surface-secondary);",
      "font-size: var(--font-size-label-small);",
      "font-weight: 600;",
    ],
  },
  {
    marker: "\n.rail-step__number {",
    declarations: [
      "display: inline-flex;",
      "align-items: center;",
      "justify-content: center;",
      "width: var(--size-rail-badge);",
      "height: var(--size-rail-badge);",
      "background: var(--surface-panel);",
      "border-radius: var(--radius-full);",
      "font-family: var(--font-mono);",
      "font-size: var(--font-size-micro);",
      "font-weight: 700;",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: '.step-rail .rail-step[aria-current="step"] .rail-step__number {',
    declarations: [
      "color: var(--primary);",
    ],
  },
  {
    marker: ".group-instance-title {",
    declarations: [
      "color: var(--on-surface);",
      "font-size: var(--font-size-title-large);",
    ],
  },
  {
    marker: ".group {",
    declarations: ["gap: var(--space-6);"],
  },
  {
    marker: ".group-section {",
    declarations: ["gap: var(--space-6);"],
  },
  {
    marker: ".group-section > :not(.card-head) {",
    declarations: ["margin-top: 0;"],
  },
  {
    marker: ".group-instance {",
    declarations: ["gap: var(--space-4);"],
  },
  {
    marker: ".group-instance .card > :not(.card-head) {",
    declarations: ["margin-top: var(--space-1);"],
  },
  {
    marker: ".group-instance .card-title {",
    declarations: [
      "display: flex;",
      "align-items: center;",
      "gap: var(--space-2);",
      "color: var(--on-surface-secondary);",
      "font-size: var(--font-size-label-small);",
      "font-weight: 500;",
    ],
  },
  {
    marker: ".group-instance .card-type-icon {",
    declarations: [
      "flex: none;",
      "margin-right: 0;",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: ".template-choice {",
    declarations: [
      "border: 1px solid var(--outline);",
      "border-radius: var(--radius);",
      "background: var(--surface-panel);",
    ],
  },
  {
    marker: ".template-choice input {",
    declarations: ["accent-color: var(--primary);"],
  },
  {
    marker: ".editor-step {",
    declarations: [
      "border: 1px solid var(--hairline);",
      "border-radius: var(--radius);",
      "background: var(--surface-panel);",
    ],
  },
  {
    marker: ".editor-locales {",
    declarations: [
      "display: flex;",
      "flex-wrap: wrap;",
      "gap: var(--space-2);",
    ],
  },
  {
    marker: ".editor-locales .editor-hint {",
    declarations: ["flex-basis: 100%;", "margin: 0;"],
  },
  {
    marker: ".editor-locales .select-control {",
    declarations: ["margin-top: 0;"],
  },
  {
    marker: ".editor-locales select {",
    declarations: ["width: auto;"],
  },
  {
    marker: ".editor-locale-chip {",
    declarations: [
      "border: 1px solid var(--hairline);",
      "border-radius: var(--radius-small);",
      "background: var(--surface-input);",
    ],
  },
  {
    marker: ".editor-locale-fields {",
    declarations: ["display: grid;", "gap: var(--space-2);"],
  },
  {
    marker: ".editor-locale-field__tag {",
    declarations: [
      "display: block;",
      "color: var(--on-surface-secondary);",
      "font-size: var(--font-size-label-small);",
    ],
  },
  {
    marker: ".editor-options {",
    declarations: [
      "display: flex;",
      "flex-direction: column;",
      "gap: var(--space-2);",
    ],
  },
  {
    marker: ".editor-option-row {",
    declarations: ["display: flex;", "width: 100%;", "gap: var(--space-2);"],
  },
  {
    marker: ".editor-grid > .field:has(.editor-options) {",
    declarations: ["grid-column: 1 / -1;"],
  },
  {
    marker: ".editor-option-row input {",
    declarations: [
      "flex: 1 1 var(--space-16);",
      "min-width: 0;",
      "margin-top: 0;",
    ],
  },
  {
    marker: ".editor-children {",
    declarations: [
      "padding: var(--space-3);",
      "border-radius: var(--radius);",
      "background: var(--surface-desk);",
    ],
  },
  {
    marker: ".editor-disclosure {",
    declarations: ["color: var(--primary);", "transform: rotate(-90deg);"],
  },
  {
    marker: ".start {",
    declarations: [
      "max-width: var(--measure-card);",
      "gap: var(--space-8);",
    ],
  },
  {
    marker: ".start-badge {",
    declarations: [
      "border: 1px solid var(--hairline);",
      "border-radius: var(--radius-small);",
      "background: var(--surface-input);",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: ".start-card {",
    declarations: [
      "border: 1px solid var(--hairline);",
      "border-radius: var(--radius);",
      "background: var(--surface-desk);",
    ],
  },
  {
    marker: ".start-choices {",
    declarations: [
      "list-style: none;",
      "border-top: 1px solid var(--hairline);",
    ],
  },
  {
    marker: ".start-choice {",
    declarations: [
      "display: grid;",
      "border-bottom: 1px solid var(--hairline);",
    ],
  },
  {
    marker: ".start-choice__title {",
    declarations: ["font-size: var(--font-size-title-large);"],
  },
  {
    marker: ".start-choice__body {",
    declarations: ["color: var(--on-surface-secondary);"],
  },
  {
    marker: ".start-privacy {",
    declarations: [
      "display: flex;",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: ".question-example__label {",
    declarations: [
      "font-weight: 500;",
      "color: var(--on-surface-secondary);",
    ],
  },
  {
    marker: ".rating-option:has(input:checked) {",
    declarations: ["background: var(--primary-container);"],
  },
  {
    marker: "\n.rail-step__status {",
    declarations: ["color: var(--primary);"],
  },
  {
    marker: ".check {",
    declarations: ["color: var(--on-surface-secondary);"],
  },
  {
    marker: ".notice {",
    declarations: [
      "background: var(--primary-container);",
      "color: var(--on-surface);",
    ],
  },
  {
    marker: ".notice--ok {",
    declarations: ["background: var(--surface-hover);"],
  },
  {
    marker: ".toast--ok {",
    declarations: ["background: var(--primary);"],
  },
  {
    marker: "dialog.dialog::backdrop {",
    declarations: ["background: var(--dialog-scrim);"],
  },
  {
    marker: ".shortcuts-row__keys {",
    declarations: [
      "border-radius: var(--radius-small);",
      "font-family: var(--font-mono);",
      "font-size: var(--font-size-label-small);",
    ],
  },
  {
    marker: ".tab-takeover {",
    declarations: [
      "border: 1px solid var(--warning-outline);",
      "background: var(--warning-container);",
    ],
  },
  {
    marker: ".pwa-update,",
    declarations: [
      "border: 1px solid var(--warning-outline);",
      "border-radius: var(--radius);",
      "background: var(--warning-container);",
    ],
  },
] as const;

Deno.test("clearcv screens: remaining roles use the shared semantic tokens", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, CLEARCV_SCREEN_RULES);

  const successNotice = ruleFromMarker(styles, ".notice--ok {");
  assert(!successNotice.includes("color:"), "success notice text must inherit");

  const startTitle = ruleFromMarker(styles, ".start-hero .screen-title {");
  assert(!startTitle.includes("font-size:"));
  assert(!startTitle.includes("line-height:"));
  assert(!startTitle.includes("letter-spacing:"));
});

Deno.test("clearcv group cards: sibling fields keep one spacing source so inputs align", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, [
    {
      marker: ".group-instance .card {",
      declarations: [
        "display: flex;",
        "flex-direction: column;",
      ],
    },
    {
      marker: ".group-instance .card > :not(.card-head) {",
      declarations: ["margin-top: var(--space-1);"],
    },
    {
      marker: ".group-instance .card input,",
      declarations: ["margin-top: 0;"],
    },
  ]);

  const controlReset = ruleFromMarker(styles, ".group-instance .card input,");
  for (
    const selector of [
      ".group-instance .card select,",
      ".group-instance .card textarea,",
      ".group-instance .card .select-control {",
    ]
  ) {
    assert(
      controlReset.includes(selector),
      `control reset must cover ${selector}`,
    );
  }
});

Deno.test("clearcv education rows: graduation rows, switch and add button use the shared tokens", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, [
    {
      marker: ".group-rows {",
      declarations: [
        "border: 1px solid var(--outline);",
        "border-radius: var(--radius);",
      ],
    },
    {
      marker: ".group-rows > * + * {",
      declarations: ["border-top: 1px solid var(--hairline);"],
    },
    {
      marker: ".group-instance .group-rows .card {",
      declarations: [
        "flex-direction: row;",
        "align-items: center;",
        "justify-content: space-between;",
        "gap: var(--space-3);",
        "padding: var(--space-3) var(--space-4);",
      ],
    },
    {
      marker: ".group-rows .field input {",
      declarations: ["width: var(--measure-period-year);"],
    },
    {
      marker: ".yes-no-switch__track {",
      declarations: [
        "width: var(--size-switch-width);",
        "height: var(--size-switch-height);",
        "border: var(--size-switch-border) solid var(--outline);",
        "border-radius: var(--radius-full);",
        "background: var(--surface-input);",
      ],
    },
    {
      marker: ".yes-no-switch:has(input:checked) .yes-no-switch__track {",
      declarations: [
        "border-color: var(--primary);",
        "background: var(--primary);",
      ],
    },
    {
      marker:
        ".yes-no-switch:has(input:checked) .yes-no-switch__track::after {",
      declarations: [
        "transform: translate(var(--size-switch-travel), -50%);",
      ],
    },
    {
      marker: "button.group-add {",
      declarations: [
        "border-color: transparent;",
        "border-radius: var(--radius-full);",
        "background: var(--primary-container);",
        "color: var(--primary);",
      ],
    },
  ]);
});

Deno.test("clearcv question cards: ordinary fields lose only their outer box", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, [
    {
      marker: "\n.card {",
      declarations: [
        "background: var(--surface-panel);",
        "border: 1px solid var(--hairline);",
        "padding: var(--space-4);",
      ],
    },
    {
      marker: ".question-card {",
      declarations: [
        "padding: 0;",
        "border: 0;",
        "background: transparent;",
      ],
    },
    {
      marker: ".question-card.card--error {",
      declarations: [
        "border: 1px solid var(--error);",
        "padding: var(--space-4);",
      ],
    },
  ]);
  assert(
    !styles.includes("\n.card--filled {"),
    "valid question cards must not have an outer border",
  );
});

const CLEARCV_LEGACY_MARKERS = [
  "var(--gold)",
  "var(--on-gold)",
  "var(--success-container)",
  "--success-container:",
  "--panel-trace",
  "--ink-hairline",
  "text-transform: uppercase",
  "letter-spacing: var(--tracking-",
  "border-top: 2px solid var(--primary)",
  "border-left: 2px solid var(--hairline)",
  ".start-card--gold",
  ".start-card__eyebrow",
  ".start-card__context",
  ".start-facts",
  ".screen-count",
  ".app-topbar__brand::before",
] as const;

Deno.test("clearcv tokens: component rules reject legacy signatures and local colours", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const componentStart = styles.indexOf("\n* {");
  assert(componentStart >= 0);
  const components = styles.slice(componentStart);

  for (const marker of CLEARCV_LEGACY_MARKERS) {
    assert(!styles.includes(marker), `legacy marker remains: ${marker}`);
  }
  assert(!components.includes("color-mix("));
  assert(!/#[0-9a-f]{3,8}\b|rgba?\(/i.test(components));
});

Deno.test("clearcv topbar: the wide workspace follows the finish mock grid", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const compact = styles.replace(/\s+/g, " ");
  const wideStart = styles.indexOf("@media (min-width: 80em)");
  const wideEnd = styles.indexOf("@media (max-width: 56.25em)");
  assert(wideStart >= 0, "wide workspace media query is missing");
  assert(wideEnd > wideStart, "compact media query must follow the wide one");
  const wide = styles.slice(wideStart, wideEnd).replace(/\s+/g, " ");

  assert(compact.includes(
    `--measure-preview-zone: var(${PREVIEW_RAIL_WIDTH_PROPERTY});`,
  ));
  assert(wide.includes(
    "grid-template-columns: var(--measure-sidebar) minmax(0, 1fr) var(--measure-preview-zone);",
  ));
  assert(wide.includes(".app-topbar--workspace .app-topbar__left"));
  assert(wide.includes(".app-topbar--workspace .app-topbar__status"));
  assert(wide.includes(".app-topbar--workspace .app-topbar__navigation"));
  assertRuleDeclarations(styles, [
    {
      marker: ".app-topbar--workspace .app-topbar__left {",
      declarations: ["padding-inline: var(--space-6);"],
    },
    {
      marker: ".app-topbar--workspace .app-topbar__status {",
      declarations: ["padding-inline: var(--space-8);"],
    },
    {
      marker: ".app-topbar--workspace .app-topbar__actions {",
      declarations: [
        "padding-left: var(--space-6);",
        "padding-right: var(--space-8);",
      ],
    },
  ]);
});

Deno.test("clearcv sidebar: step rows match the button sticker sheet", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, [
    {
      marker: "\n.rail-step {",
      declarations: [
        "padding: var(--space-2) var(--space-6);",
        "border-radius: var(--radius-none);",
        "color: var(--on-surface);",
      ],
    },
    {
      marker: ".step-rail .rail-step:hover {",
      declarations: ["background: var(--surface-step-hover);"],
    },
    {
      marker: "\n.rail-step__icon {",
      declarations: ["color: var(--on-surface-secondary);"],
    },
    {
      marker: "\n.rail-step__title {",
      declarations: [
        "min-width: 0;",
        "overflow: hidden;",
        "text-overflow: ellipsis;",
        "white-space: nowrap;",
      ],
    },
    {
      marker: '.step-rail .rail-step[aria-current="step"] .rail-step__title {',
      declarations: [
        "font-size: var(--font-size-title-medium);",
        "font-weight: 600;",
      ],
    },
    {
      marker: '.step-rail .rail-step[aria-current="step"]:focus-visible {',
      declarations: ["outline-color: var(--surface-panel);"],
    },
    {
      marker: "\n.rail-step:focus-visible {",
      declarations: ["outline-offset: -2px;"],
    },
  ]);

  const step = ruleFromMarker(styles, "\n.rail-step {");
  assert(!step.includes("border:"), "step rows carry no resting border");

  const active = ruleFromMarker(
    styles,
    '.step-rail .rail-step[aria-current="step"],',
  );
  assert(!active.includes("gap:"), "active rows keep the resting gap");
  assert(!active.includes("border-color:"), "active rows carry no border");
});

Deno.test("clearcv sidebar: utility rows match the button sticker sheet", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");

  assertRuleDeclarations(styles, [
    {
      marker: ".app-sidebar__foot .text-button,",
      declarations: [
        "padding: var(--space-2) var(--space-6);",
        "border-radius: var(--radius-none);",
        "border-color: transparent;",
        "color: var(--on-surface-secondary);",
        "font-size: var(--font-size-label-medium);",
        "width: 100%;",
        "justify-content: flex-start;",
      ],
    },
    {
      marker: ".app-sidebar__foot .text-button:hover:not(:disabled) {",
      declarations: [
        "background: var(--surface-panel);",
        "border-color: transparent;",
        "color: var(--on-surface);",
      ],
    },
    {
      marker: ".app-sidebar__foot button:focus-visible,",
      declarations: ["outline-offset: -2px;"],
    },
    {
      marker: "\n.sidebar-template__name {",
      declarations: ["border: 1px solid var(--hairline);"],
    },
    {
      marker: "\n.storage-footnote__state {",
      declarations: [
        "padding-inline: var(--space-6);",
        "color: var(--on-surface-secondary);",
      ],
    },
    {
      marker: ".app-sidebar__foot .storage-action--primary {",
      declarations: ["color: var(--primary);"],
    },
    {
      marker:
        ".app-sidebar__foot .storage-action--primary:hover:not(:disabled) {",
      declarations: ["color: var(--primary);"],
    },
    {
      marker: ".app-sidebar__foot .sidebar-start-over:hover:not(:disabled) {",
      declarations: [
        "background: var(--error-container);",
        "color: var(--error);",
      ],
    },
    {
      marker: ".app-sidebar__foot .sidebar-start-over:focus-visible {",
      declarations: ["outline-color: var(--error);"],
    },
  ]);
});

Deno.test("clearcv finish: viewer chrome and readiness rail match the finish mock", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const compact = styles.replace(/\s+/g, " ");

  assertRuleDeclarations(styles, [
    {
      marker: "\n.finish-preview {",
      declarations: [
        "border: 1px solid var(--preview-chrome-border);",
        "border-radius: var(--radius-medium);",
      ],
    },
    {
      marker: "\n.finish-preview__chrome {",
      declarations: [
        "background: var(--preview-toolbar-bg);",
        "border-bottom: 1px solid var(--preview-chrome-border);",
      ],
    },
    {
      marker: "\n.finish-preview__filename {",
      declarations: [
        "font-size: var(--font-size-body-small);",
        "font-weight: 400;",
      ],
    },
    {
      marker: "\n.finish-preview__pages {",
      declarations: [
        "margin-inline: auto;",
        "font-family: var(--font-mono);",
        "font-size: var(--font-size-micro);",
        "color: var(--preview-chrome-text);",
      ],
    },
    {
      marker: "\n.finish-preview__download {",
      declarations: [
        "min-width: var(--size-control-medium);",
        "min-height: var(--size-control-medium);",
      ],
    },
    {
      marker: "\n.finish-preview__frame {",
      declarations: ["background: var(--preview-chrome-bg);"],
    },
    {
      marker: "\n.finish-step__body {",
      declarations: [
        "grid-template-columns: minmax(0, 1fr) var(--measure-finish-rail);",
      ],
    },
    {
      marker: "\n.finish-card--tinted {",
      declarations: ["background: var(--surface-subtle);"],
    },
    {
      marker: "\n.finish-card .card-title {",
      declarations: ["font-size: var(--font-size-title-medium);"],
    },
    {
      marker: "\n.finish-card__clear:disabled {",
      declarations: [
        "background: var(--surface-desk);",
        "border: 1px solid var(--hairline);",
        "opacity: 0.6;",
      ],
    },
    {
      marker: "\n.storage-footnote__state {",
      declarations: [
        "font-size: var(--font-size-label-small);",
        "font-weight: 500;",
      ],
    },
    {
      marker: "\n.topbar-progress {",
      declarations: ["height: var(--space-1);"],
    },
    {
      marker: "\n.locale-switcher {",
      declarations: ["padding: var(--space-1);"],
    },
    {
      marker: "\n.locale-switcher__text {",
      declarations: [
        "min-height: var(--size-control-medium);",
        "font-size: var(--font-size-label-medium);",
        "font-weight: 500;",
      ],
    },
    {
      marker: "\n.app-topbar__status {",
      declarations: ["justify-content: space-between;", "flex: 1;"],
    },
    {
      marker: ".app-sidebar__foot .sidebar-template__button {",
      declarations: ["color: var(--on-surface);"],
    },
    {
      marker: "\n.sidebar-template__label {",
      declarations: ["flex: 1;"],
    },
  ]);

  assert(
    compact.includes("@media (max-width: 80em)"),
    "finish grid stacks below the mock xl breakpoint",
  );
  assert(
    !styles.includes("--preview-chrome-secondary"),
    "obsolete chrome token removed",
  );
  const preview = ruleFromMarker(styles, "\n.finish-preview {");
  assert(
    !preview.includes("box-shadow"),
    "finish preview stays flat like the mock",
  );
  const chrome = ruleFromMarker(styles, "\n.finish-preview__chrome {");
  assert(
    !chrome.includes("border-radius: var(--radius-medium)"),
    "container clips the chrome corners",
  );
});

Deno.test("clearcv topbar: the brand never shrinks under the locale switcher", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const brandStart = styles.indexOf(".app-topbar__brand {");
  assert(brandStart >= 0, "brand rule is missing");
  const brandRule = styles.slice(
    brandStart,
    styles.indexOf("}", brandStart),
  );

  assert(
    !brandRule.includes("min-width"),
    "the brand must keep its content width so the switcher cannot cover it",
  );
});

Deno.test("clearcv topbar: the compact workspace reflows navigation onto a second row", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const compactStart = styles.indexOf("@media (max-width: 35em)");
  assert(compactStart >= 0);
  const compact = styles.slice(compactStart).replace(/\s+/g, " ");

  assert(compact.includes(
    ".app-topbar--workspace { display: grid; grid-template-columns: auto minmax(0, 1fr) auto;",
  ));
  assert(compact.includes(
    ".app-topbar--workspace .app-topbar__left { grid-column: 2; grid-row: 1;",
  ));
  assert(compact.includes(
    ".app-topbar--workspace .app-topbar__status { grid-column: 3; grid-row: 1;",
  ));
  assert(compact.includes(
    ".app-topbar--workspace .app-topbar__actions { grid-column: 1 / -1; grid-row: 2; display: flex;",
  ));
  assert(compact.includes("justify-content: space-between;"));
  assert(compact.includes(
    ".locale-switcher__text { min-width: var(--size-touch-target);",
  ));
});

Deno.test("clearcv typography: compact displays use the mobile role", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const compactStart = styles.indexOf("@media (max-width: 35em)");
  assert(compactStart >= 0);
  const compact = styles.slice(compactStart).replace(/\s+/g, " ");

  assert(compact.includes(
    ".screen-title, .start-hero .screen-title { font-size: var(--font-size-display-mobile); line-height: 1.27;",
  ));
});

Deno.test("clearcv editor: compact option inputs keep their readable wrapped basis", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const compactStart = styles.indexOf("@media (max-width: 35em)");
  assert(compactStart >= 0);
  const compact = styles.slice(compactStart).replace(/\s+/g, " ");

  assert(compact.includes(
    ".editor-option-row input { flex-basis: var(--measure-sidebar);",
  ));
});
