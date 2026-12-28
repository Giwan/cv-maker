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

const DARK_TOKENS = {
  "--primary": "#AAC7FF",
  "--primary-hover": "#C5D8FF",
  "--on-primary": "#003064",
  "--primary-container": "#264778",
  "--surface-desk": "#131315",
  "--surface-panel": "#1F1F21",
  "--surface-input": "#2A2A2C",
  "--surface-hover": "#353437",
  "--on-surface": "#E4E2E4",
  "--on-surface-secondary": "#C0C6D6",
  "--hairline": "#414754",
  "--outline": "#8B91A0",
  "--error": "#FFB4AA",
  "--error-container": "#930007",
  "--warning": "#FFB691",
} as const;

const DARK_CONTRAST_PAIRS = [
  { foreground: "#E4E2E4", background: "#131315", minimum: 7 },
  { foreground: "#E4E2E4", background: "#1F1F21", minimum: 7 },
  { foreground: "#E4E2E4", background: "#2A2A2C", minimum: 7 },
  { foreground: "#C0C6D6", background: "#131315", minimum: 7 },
  { foreground: "#C0C6D6", background: "#1F1F21", minimum: 7 },
  { foreground: "#C0C6D6", background: "#2A2A2C", minimum: 4.5 },
  { foreground: "#AAC7FF", background: "#131315", minimum: 7 },
  { foreground: "#AAC7FF", background: "#1F1F21", minimum: 7 },
  { foreground: "#003064", background: "#AAC7FF", minimum: 7 },
  { foreground: "#AAC7FF", background: "#264778", minimum: 4.5 },
  { foreground: "#E4E2E4", background: "#353437", minimum: 7 },
  { foreground: "#FFB4AA", background: "#930007", minimum: 4.5 },
  { foreground: "#FFB4AA", background: "#1F1F21", minimum: 4.5 },
  { foreground: "#8B91A0", background: "#131315", minimum: 3 },
  { foreground: "#8B91A0", background: "#1F1F21", minimum: 3 },
  { foreground: "#8B91A0", background: "#2A2A2C", minimum: 3 },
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

Deno.test("clearcv dark: media query block exists with dark token overrides", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const darkBlock = extractDarkBlock(styles);

  for (const [token, value] of Object.entries(DARK_TOKENS)) {
    assert(
      darkBlock.includes(`${token}: ${value};`),
      `${token} must be ${value} in dark mode`,
    );
  }
});

Deno.test("clearcv dark: color tokens meet WCAG contrast minimums", () => {
  for (const pair of DARK_CONTRAST_PAIRS) {
    const ratio = contrastRatio(pair.foreground, pair.background);
    assert(
      ratio >= pair.minimum,
      `${pair.foreground} on ${pair.background} reached ${
        ratio.toFixed(2)
      }:1, expected ${pair.minimum}:1`,
    );
  }
});

Deno.test("clearcv dark: warning container uses color-mix from dark tokens", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const darkBlock = extractDarkBlock(styles);

  assert(
    darkBlock.includes(
      "--warning-container: color-mix(in srgb, var(--warning) 8%, var(--surface-panel));",
    ),
    "warning-container must derive from dark warning and surface-panel",
  );
  assert(
    darkBlock.includes(
      "--warning-outline: color-mix(in srgb, var(--warning) 45%, var(--outline));",
    ),
    "warning-outline must derive from dark warning and outline",
  );
});

Deno.test("clearcv dark: selection and scrim derive from dark tokens", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const darkBlock = extractDarkBlock(styles);

  assert(
    darkBlock.includes(
      "--selection: color-mix(in srgb, var(--primary) 20%, transparent);",
    ),
    "selection must derive from dark primary",
  );
  assert(
    darkBlock.includes(
      "--scrim: color-mix(in srgb, var(--on-surface) 32%, transparent);",
    ),
    "scrim must derive from dark on-surface",
  );
  assert(
    darkBlock.includes(
      "--dialog-scrim: color-mix(in srgb, var(--on-surface) 45%, transparent);",
    ),
    "dialog-scrim must derive from dark on-surface",
  );
});

Deno.test("clearcv dark: shadow tokens use deeper black for dark surfaces", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const darkBlock = extractDarkBlock(styles);

  assert(
    darkBlock.includes("--shadow-sheet: 0 0.5rem 1.5rem rgb(0 0 0 / 40%);"),
    "shadow-sheet must be deeper in dark mode",
  );
  assert(
    darkBlock.includes("--shadow-dialog: 0 1rem 3rem rgb(0 0 0 / 50%);"),
    "shadow-dialog must be deeper in dark mode",
  );
});

Deno.test("clearcv dark: html color-scheme meta supports light dark", async () => {
  const html = await Deno.readTextFile("src/ui-preact/index.html");
  assert(
    html.includes('<meta name="color-scheme" content="light dark">'),
    "color-scheme meta must allow both light and dark",
  );
});

Deno.test("clearcv dark: light tokens remain as the default in :root", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const rootStart = styles.indexOf(":root {");
  const rootEnd = styles.indexOf("}", rootStart);
  const rootBlock = styles.slice(rootStart, rootEnd);

  assert(
    rootBlock.includes("--primary: #0052a3;"),
    "light primary must remain the :root default",
  );
  assert(
    rootBlock.includes("--surface-desk: #f5f5f7;"),
    "light surface-desk must remain the :root default",
  );
  assert(
    rootBlock.includes("--on-surface: #1d1d1f;"),
    "light on-surface must remain the :root default",
  );
});

Deno.test("clearcv dark: no hardcoded hex colours outside token blocks", async () => {
  const styles = await Deno.readTextFile("src/ui/app-styles.css");
  const componentStart = styles.indexOf("\n* {");
  assert(componentStart >= 0);
  const components = styles.slice(componentStart);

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
