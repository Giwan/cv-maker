import { assert, assertEquals } from "./assert.ts";
import {
  describeViolations,
  findComments,
  findHardcodedCssColours,
  findLiteralZIndexes,
  findMisplacedIconPaths,
  findMisplacedTypes,
  findNonTokenSpacingValues,
  findOversizedDocuments,
  findRawEmptyChecks,
  findRawFallbacks,
  findRawStringComparisons,
  findRawTypeChecks,
  findRepeatedDynamicImports,
  findRepeatedTechnicalLiterals,
  findTranslucentOverlayBackgrounds,
  readDocumentFiles,
  readSourceFiles,
} from "./source-scan.ts";
import { findJsxViolations } from "./jsx-scan.ts";
import { QUESTION_TYPES } from "../src/constants/questions.ts";
import { SHELL_NARROW_QUERY } from "../src/constants/ui.ts";
import { PREVIEW_RAIL_WIDE_QUERY } from "../src/constants/preview.ts";
import { isAnswerFieldType } from "../src/ui-preact/fields/answer-field.tsx";

const files = await readSourceFiles();

Deno.test("browser code has no implicit persistent storage writes", () => {
  const forbidden = ["localStorage", "sessionStorage", "document.cookie"];
  const storageOwners = ["src/ui-preact/local-storage.ts"];
  const offenders = files.filter((file) =>
    !storageOwners.includes(file.path) &&
    forbidden.some((term) => file.text.includes(term))
  ).map((file) => file.path);
  assertEquals(offenders, []);
  const indexedDbUsers = files.filter((file) => file.text.includes("indexedDB"))
    .map((file) => file.path);
  assertEquals(indexedDbUsers, ["src/runtime/browser/browser-draft-store.ts"]);
});

Deno.test("elk vraagtype heeft een Preact-veldcomponent", () => {
  for (const type of QUESTION_TYPES) {
    assert(
      isAnswerFieldType(type),
      `Vraagtype ${type} hoort een veldcomponent in src/ui-preact/fields/ te hebben.`,
    );
  }
});

Deno.test("typen staan in src/types/", () => {
  const violations = findMisplacedTypes(files);
  assert(
    violations.length === 0,
    `Zet type- en interfacedefinities in src/types/:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("geen commentaar in de broncode", () => {
  const violations = findComments(files);
  assert(
    violations.length === 0,
    `Vervang commentaar door een kleine functie met een duidelijke naam:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent commentaar", () => {
  const violations = findComments([
    { path: "src/probe.ts", text: "// uitleg\nconst x = 1;" },
    { path: "src/probe.ts", text: "/** blok */\nconst x = 1;" },
  ]);
  assertEquals(violations.length, 2);
});

Deno.test("kleuren in de stylesheets gaan via custom properties", async () => {
  const siteCss = await Deno.readTextFile("site/site.css");
  const appCss = await Deno.readTextFile("src/ui/app-styles.css");
  const violations = findHardcodedCssColours([
    { path: "site/site.css", text: siteCss },
    { path: "src/ui/app-styles.css", text: appCss },
  ]);
  assert(
    violations.length === 0,
    `Zet kleuren in :root-custom-properties en gebruik var() in regels:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent hardcoded css-kleuren", () => {
  const text = [
    ":root {",
    "  --brand: #ffffff;",
    "  --surface:",
    "    #ffffff;",
    "}",
    ".rule {",
    "  color: #ffffff;",
    "  background: rgb(1 2 3 / 50%);",
    "  border-color: red;",
    "  outline-color: transparent;",
    "  fill: currentColor;",
    "}",
    ".outside {",
    "  --label: #ffffff;",
    "}",
  ].join("\n");
  const violations = findHardcodedCssColours([
    { path: "site/probe.css", text },
  ]);

  assertEquals(violations.map((violation) => violation.line), [7, 8, 9, 14]);
});

Deno.test("overlay-oppervlakken hebben een dekkende achtergrond", async () => {
  const appCss = await Deno.readTextFile("src/ui/app-styles.css");
  const siteCss = await Deno.readTextFile("site/site.css");
  const violations = findTranslucentOverlayBackgrounds([
    { path: "src/ui/app-styles.css", text: appCss },
    { path: "site/site.css", text: siteCss },
  ]);
  assert(
    violations.length === 0,
    `Overlays (position: fixed of sticky) vragen een dekkende achtergrond; translucide tokens horen bij chrome in de flow:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent transparante overlay-achtergronden", () => {
  const text = [
    ":root {",
    "  --trace: rgb(255 255 255 / 55%);",
    "  --panel: #ffffff;",
    "}",
    ".rail {",
    "  position: fixed;",
    "  inset: 0;",
    "  background: var(--trace);",
    "}",
    ".toast {",
    "  position: sticky;",
    "  background: var(--panel);",
    "}",
    ".flow {",
    "  background: var(--trace);",
    "}",
    ".scrim {",
    "  position: absolute;",
    "  background: var(--trace);",
    "}",
    "@media (max-width: 40em) {",
    "  .flow {",
    "    position: fixed;",
    "  }",
    "}",
    "@media (max-width: 40em) {",
    "  .card {",
    "    position: fixed;",
    "    background: var(--trace);",
    "    background: var(--panel);",
    "  }",
    "}",
    ".ghost {",
    "  position: fixed;",
    "  background: rgb(255 255 255 / 50%);",
    "}",
    ".wash {",
    "  position: fixed;",
    "  background: color-mix(in srgb, var(--panel) 40%, transparent);",
    "}",
    ".veil {",
    "  position: fixed;",
    "  background: var(--trace);",
    "}",
  ].join("\n");
  const violations = findTranslucentOverlayBackgrounds(
    [{ path: "site/probe.css", text }],
    { "site/probe.css": [".veil"] },
  );

  assertEquals(violations.map((violation) => violation.line), [8, 15, 35, 39]);
});

Deno.test("z-index-lagen gaan via custom properties", async () => {
  const siteCss = await Deno.readTextFile("site/site.css");
  const appCss = await Deno.readTextFile("src/ui/app-styles.css");
  const violations = findLiteralZIndexes([
    { path: "site/site.css", text: siteCss },
    { path: "src/ui/app-styles.css", text: appCss },
  ]);
  assert(
    violations.length === 0,
    `Leg lagen in :root-custom-properties en gebruik var() in regels:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("margin, padding en gap gaan via spacing-tokens", async () => {
  const siteCss = await Deno.readTextFile("site/site.css");
  const appCss = await Deno.readTextFile("src/ui/app-styles.css");
  const tokens = await Deno.readTextFile("site/design-tokens.css");
  const violations = findNonTokenSpacingValues([
    { path: "site/site.css", text: siteCss },
    { path: "src/ui/app-styles.css", text: appCss },
    { path: "site/design-tokens.css", text: tokens },
  ]);
  assert(
    violations.length === 0,
    `Gebruik --space-* tokens, 0, auto of CSS-wide keywords:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent non-token spacing", () => {
  const tokens = [
    ":root {",
    "  --space-4: 1rem;",
    "  --space-8: 2rem;",
    "}",
  ].join("\n");
  const text = [
    ":root {",
    "  --space-local: 13px;",
    "}",
    ".card {",
    "  padding: 16px;",
    "  margin: 0 auto;",
    "  gap: var(--space-4);",
    "}",
    ".fluid {",
    "  padding: clamp(var(--space-4), 3vw, var(--space-8));",
    "}",
    ".calc {",
    "  margin: calc(100% - var(--space-4));",
    "}",
    ".unknown {",
    "  margin: var(--space-missing);",
    "}",
    ".alias {",
    "  padding: var(--space-local);",
    "}",
    ".hidden {",
    "  margin: -1px;",
    "}",
  ].join("\n");
  const violations = findNonTokenSpacingValues(
    [
      { path: "site/design-tokens.css", text: tokens },
      { path: "site/probe.css", text },
    ],
    { "site/probe.css": [".hidden"] },
  );

  assertEquals(violations.map((violation) => violation.line), [
    2,
    5,
    10,
    13,
    16,
  ]);
});

Deno.test("media-query-constanten komen letterlijk voor in app-styles.css", async () => {
  const css = await Deno.readTextFile("src/ui/app-styles.css");
  for (const query of [SHELL_NARROW_QUERY, PREVIEW_RAIL_WIDE_QUERY]) {
    assert(
      css.includes(`@media ${query}`),
      `De media-query ${query} uit de constants moet letterlijk in src/ui/app-styles.css staan.`,
    );
  }
});

Deno.test("geen losse stringvergelijkingen in de broncode", () => {
  const violations = findRawStringComparisons(files);
  assert(
    violations.length === 0,
    `Gebruik een constante uit src/constants/:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("geen herhaalde dynamische imports in de broncode", () => {
  const violations = findRepeatedDynamicImports(files);
  assert(
    violations.length === 0,
    `Gebruik één benoemde loader voor elke dynamische modulegrens:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent herhaalde dynamische imports", () => {
  const violations = findRepeatedDynamicImports([
    {
      path: "src/probe.ts",
      text: "const first = await import(\n" +
        '  "../application/pdf-import.ts"\n' +
        ");\n" +
        'const second = await import("../application/pdf-import.ts");\n' +
        'const third = await import("../application/pdf-export.ts");',
    },
  ]);
  assertEquals(violations.length, 2);
  assertEquals(violations.map((violation) => violation.line), [1, 4]);
});

Deno.test("de scanner herkent een type buiten src/types/", () => {
  const violations = findMisplacedTypes([
    { path: "src/probe.ts", text: "export type Foo = string;" },
    { path: "src/types/probe.ts", text: "export type Foo = string;" },
    {
      path: "src/probe.ts",
      text: 'import {\n  type Foo,\n} from "./x.ts";',
    },
  ]);
  assertEquals(violations.length, 1);
});

Deno.test("iconen staan in src/constants/icons.ts", () => {
  const violations = findMisplacedIconPaths(files);
  assert(
    violations.length === 0,
    `Zet SVG-iconpaden in src/constants/icons.ts:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent een icoon buiten src/constants/icons.ts", () => {
  const violations = findMisplacedIconPaths([
    { path: "src/constants/ui.ts", text: 'export const X_ICON_PATH = "M1";' },
    {
      path: "src/constants/icons.ts",
      text: 'export const X_ICON_PATH = "M1";',
    },
  ]);
  assertEquals(violations.length, 1);
});

Deno.test("technische literals in scripts worden niet herhaald", () => {
  const violations = findRepeatedTechnicalLiterals(files);
  assert(
    violations.length === 0,
    `Gebruik een gedeelde constante of helper voor technische literals:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent herhaalde technische literals", () => {
  const probe = (text: string) => ({ path: "scripts/probe.ts", text });
  const violations = findRepeatedTechnicalLiterals([
    probe('run("cp", ["-R"]);'),
    { path: "scripts/other.ts", text: 'copy("cp");' },
    { path: "main.ts", text: 'again("cp");' },
    { path: "src/ui.ts", text: 'ignored("cp");' },
    probe('if (typeof value === "string") return;'),
    probe('import { x } from "cp";\nconst y = 1;'),
  ]);
  assertEquals(violations.length, 3);
});

Deno.test("lege checks gaan via predicaten", () => {
  const violations = findRawEmptyChecks(files);
  assert(
    violations.length === 0,
    `Gebruik isEmpty, hasContent of isPresent uit src/guards.ts (of cvHelpers in de webview):\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent een kale leeg-check", () => {
  const violations = findRawEmptyChecks([
    {
      path: "src/probe.ts",
      text: "if (items.length === 0) return;\nlist.filter(Boolean);",
    },
    {
      path: "src/probe.ts",
      text: "if (hasContent(items)) return;\nif (items.length > 1) grow();",
    },
    {
      path: "src/guards.ts",
      text:
        "export function hasContent(value) {\n  return value.length > 0;\n}",
    },
  ]);
  assertEquals(violations.length, 2);
});

Deno.test("typechecks gaan via predicaten", () => {
  const violations = findRawTypeChecks(files);
  assert(
    violations.length === 0,
    `Gebruik isString uit src/guards.ts:\n${describeViolations(violations)}`,
  );
});

Deno.test("de scanner herkent een raw typeof-string check", () => {
  const violations = findRawTypeChecks([
    { path: "src/probe.ts", text: 'if (typeof value === "string") return;' },
    { path: "src/probe.ts", text: 'if (typeof value !== "string") return;' },
    {
      path: "src/guards.ts",
      text: "export function isString(value) {\n" +
        '  return typeof value === "string";\n' +
        "}",
    },
    { path: "src/probe.ts", text: 'if (typeof value === "object") return;' },
  ]);
  assertEquals(violations.length, 2);
});

Deno.test("de scanner herkent een losse stringvergelijking", () => {
  const violations = findRawStringComparisons([
    { path: "src/probe.ts", text: 'if (value === "group") return;' },
    { path: "src/probe.ts", text: 'if (typeof value === "string") return;' },
    {
      path: "src/platform.ts",
      text: "export function isWindows(): boolean {\n" +
        '  return Deno.build.os === "windows";\n' +
        "}",
    },
    {
      path: "src/platform.ts",
      text: "export function isLinux(): boolean {\n" +
        '  return Deno.build.os === "linux";\n' +
        "}",
    },
  ]);
  assertEquals(
    violations.length,
    2,
    "Alleen de aangewezen helperfunctie mag een literal vergelijken.",
  );
});

Deno.test("JSX blijft declaratief", () => {
  const violations = findJsxViolations(files);
  assert(
    violations.length === 0,
    `Houd JSX declaratief: benoemde componenten in map(), geen inline ` +
      `handlers en geen decisions in props:\n${describeViolations(violations)}`,
  );
});

Deno.test("de scanner herkent JSX-schendingen", () => {
  const violations = findJsxViolations([
    {
      path: "src/probe.tsx",
      text: "const C = () => <button onClick={() => go()}>x</button>;",
    },
    {
      path: "src/probe.tsx",
      text: 'const C = () => <p title={a === b ? "x" : "y"}>t</p>;',
    },
    {
      path: "src/probe.tsx",
      text: "const C = ({ items }) => (\n" +
        "  <ul>\n" +
        "    {items.map((item) => <li key={item}>{item}</li>)}\n" +
        "  </ul>\n" +
        ");",
    },
    {
      path: "src/probe.tsx",
      text: "const C = () => <button onClick={go}>x</button>;",
    },
    {
      path: "src/probe.tsx",
      text: "const C = ({ items }) => (\n" +
        "  <ul>\n" +
        "    {items.map((item) => <Item key={item} item={item} />)}\n" +
        "  </ul>\n" +
        ");",
    },
  ]);
  assertEquals(
    violations.length,
    3,
    "Alleen de inline handler, de prop-beslissing en de map-markup zijn fout.",
  );
});

Deno.test("fallbacks gaan via de or-helpers", () => {
  const violations = findRawFallbacks(files);
  assert(
    violations.length === 0,
    `Gebruik orEmpty, orElse, orUndefined of orFalse uit src/guards.ts:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent een kale fallback", () => {
  const violations = findRawFallbacks([
    { path: "src/probe.ts", text: "const items = list ?? [];" },
    { path: "src/probe.ts", text: 'const name = value ?? "";' },
    { path: "src/probe.ts", text: "const flag = maybe ?? false;" },
    { path: "src/probe.ts", text: "const missing = maybe ?? undefined;" },
    { path: "src/probe.ts", text: "const other = value ?? fallback;" },
    { path: "src/guards.ts", text: "const items = list ?? [];" },
    { path: "src/selftest.ts", text: 'const text = node.textContent ?? "";' },
  ]);
  assertEquals(violations.length, 4);
});

Deno.test("documenten blijven binnen hun regelbudget", async () => {
  const violations = findOversizedDocuments(await readDocumentFiles());
  assert(
    violations.length === 0,
    `Splits het document of verplaats detail naar de eigenaar:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("de scanner herkent een te lang document", () => {
  const violations = findOversizedDocuments([
    { path: "docs/architecture.md", text: "regel\n".repeat(501) },
    { path: "docs/design.md", text: "regel\n".repeat(801) },
    { path: "docs/design.md", text: "regel\n".repeat(400) },
  ]);
  assertEquals(violations.length, 2);
});
