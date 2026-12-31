import { assert } from "./assert.ts";

function rgbChannels(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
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

const MACAW_DARK_TOKENS = {
  "--primary": "#8BB4F0",
  "--primary-hover": "#A5C8F5",
  "--on-primary": "#0A1A2F",
  "--gold": "#FFD23F",
  "--on-gold": "#1A1508",
  "--surface-desk": "#1A1815",
  "--surface-panel": "#242220",
  "--surface-input": "#2E2C28",
  "--surface-hover": "#3A3834",
  "--on-surface": "#E8E6E1",
  "--on-surface-secondary": "#C0BCB4",
  "--hairline": "#3A3834",
  "--ink-hairline": "rgb(232 230 225 / 10%)",
  "--ink-hairline-strong": "rgb(232 230 225 / 15%)",
  "--panel-trace": "rgb(36 34 32 / 55%)",
  "--panel-trace-strong": "rgb(36 34 32 / 60%)",
  "--panel-trace-hover": "rgb(36 34 32 / 80%)",
  "--success": "#6EE7B7",
  "--warning": "#FFB691",
} as const;

const MACAW_DARK_CONTRAST_PAIRS = [
  { foreground: "#E8E6E1", background: "#1A1815", minimum: 7 },
  { foreground: "#E8E6E1", background: "#242220", minimum: 7 },
  { foreground: "#E8E6E1", background: "#2E2C28", minimum: 7 },
  { foreground: "#C0BCB4", background: "#1A1815", minimum: 7 },
  { foreground: "#C0BCB4", background: "#242220", minimum: 7 },
  { foreground: "#C0BCB4", background: "#2E2C28", minimum: 7 },
  { foreground: "#8BB4F0", background: "#1A1815", minimum: 7 },
  { foreground: "#8BB4F0", background: "#242220", minimum: 7 },
  { foreground: "#0A1A2F", background: "#8BB4F0", minimum: 7 },
  { foreground: "#FFD23F", background: "#1A1815", minimum: 7 },
  { foreground: "#FFD23F", background: "#242220", minimum: 7 },
  { foreground: "#1A1508", background: "#FFD23F", minimum: 7 },
  { foreground: "#6EE7B7", background: "#1A1815", minimum: 4.5 },
  { foreground: "#FFB691", background: "#1A1815", minimum: 4.5 },
  { foreground: "#FFB691", background: "#242220", minimum: 4.5 },
] as const;

function extractDarkBlock(styles: string): string {
  const marker = "@media (prefers-color-scheme: dark)";
  const start = styles.indexOf(marker);
  assert(start >= 0, "dark mode media query must exist");
  const blockStart = styles.indexOf("{", start);
  let depth = 0;
  let end = blockStart;
  for (let i = blockStart; i < styles.length; i++) {
    if (styles[i] === "{") depth++;
    if (styles[i] === "}") {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  return styles.slice(blockStart + 1, end);
}

Deno.test("macaw dark: design-tokens.css has dark mode media query with token overrides", async () => {
  const tokens = await Deno.readTextFile("site/design-tokens.css");
  const darkBlock = extractDarkBlock(tokens);

  for (const [token, value] of Object.entries(MACAW_DARK_TOKENS)) {
    assert(
      darkBlock.includes(`${token}: ${value};`),
      `${token} must be ${value} in dark mode`,
    );
  }
});

Deno.test("macaw dark: colour tokens meet WCAG contrast minimums", () => {
  for (const pair of MACAW_DARK_CONTRAST_PAIRS) {
    const ratio = contrastRatio(pair.foreground, pair.background);
    assert(
      ratio >= pair.minimum,
      `${pair.foreground} on ${pair.background} reached ${
        ratio.toFixed(2)
      }:1, expected ${pair.minimum}:1`,
    );
  }
});

Deno.test("macaw dark: site.css overrides selection and scrim for dark mode", async () => {
  const css = await Deno.readTextFile("site/site.css");
  const darkBlock = extractDarkBlock(css);

  assert(
    darkBlock.includes("--selection: rgb(255 210 63 / 30%);"),
    "selection must use a softer gold in dark mode",
  );
  assert(
    darkBlock.includes("--scrim: rgb(0 0 0 / 72%);"),
    "scrim must use pure black in dark mode",
  );
});

Deno.test("macaw dark: template.html declares color-scheme light dark", async () => {
  const template = await Deno.readTextFile("site/template.html");
  assert(
    template.includes('<meta name="color-scheme" content="light dark">'),
    "color-scheme meta must allow both light and dark",
  );
});

Deno.test("macaw dark: light tokens remain as the default in :root", async () => {
  const tokens = await Deno.readTextFile("site/design-tokens.css");
  const rootStart = tokens.indexOf(":root {");
  const rootEnd = tokens.indexOf("}", rootStart);
  const rootBlock = tokens.slice(rootStart, rootEnd);

  assert(
    rootBlock.includes("--primary: #144b94;"),
    "light primary must remain the :root default",
  );
  assert(
    rootBlock.includes("--surface-desk: #efece6;"),
    "light surface-desk must remain the :root default",
  );
  assert(
    rootBlock.includes("--on-surface: #181715;"),
    "light on-surface must remain the :root default",
  );
  assert(
    rootBlock.includes("--gold: #ffd23f;"),
    "light gold must remain the :root default",
  );
});

Deno.test("macaw dark: no hardcoded hex colours outside token blocks in site.css", async () => {
  const css = await Deno.readTextFile("site/site.css");
  const componentStart = css.indexOf("\n* {");
  assert(componentStart >= 0);
  const components = css.slice(componentStart);

  const darkStart = components.indexOf("@media (prefers-color-scheme: dark)");
  const beforeDark = darkStart >= 0
    ? components.slice(0, darkStart)
    : components;
  const darkEnd = darkStart >= 0 ? components.indexOf("\n}", darkStart) : -1;
  const afterDark = darkEnd >= 0 ? components.slice(darkEnd + 2) : "";
  const outsideTokens = beforeDark + afterDark;

  assert(
    !/#[0-9a-f]{3,8}\b|rgba?\(/i.test(outsideTokens),
    "component rules must not contain hardcoded colours",
  );
});

Deno.test("macaw dark: no hardcoded hex colours outside token blocks in design-tokens.css", async () => {
  const tokens = await Deno.readTextFile("site/design-tokens.css");

  const darkStart = tokens.indexOf("@media (prefers-color-scheme: dark)");
  const beforeDark = darkStart >= 0 ? tokens.slice(0, darkStart) : tokens;
  const darkEnd = darkStart >= 0 ? tokens.indexOf("\n}", darkStart) : -1;
  const afterDark = darkEnd >= 0 ? tokens.slice(darkEnd + 2) : "";
  const outsideTokens = beforeDark + afterDark;

  const componentStart = outsideTokens.indexOf(
    "\n}",
    outsideTokens.indexOf(":root {"),
  );
  const components = componentStart >= 0
    ? outsideTokens.slice(componentStart + 2)
    : "";

  assert(
    !/#[0-9a-f]{3,8}\b|rgba?\(/i.test(components),
    "content outside :root must not contain hardcoded colours",
  );
});
