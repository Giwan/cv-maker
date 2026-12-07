import { assert, assertEquals } from "./assert.ts";
import {
  describeViolations,
  findComments,
  findMisplacedTypes,
  findRawEmptyChecks,
  findRawStringComparisons,
  readSourceFiles,
} from "./source-scan.ts";
import { QUESTION_TYPES } from "../src/constants/questions.ts";
import { isAnswerFieldType } from "../src/ui-preact/fields/answer-field.tsx";

const files = await readSourceFiles();

Deno.test("browser code has no implicit persistent storage writes", () => {
  const forbidden = ["localStorage", "sessionStorage", "document.cookie"];
  const offenders = files.filter((file) =>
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

Deno.test("geen losse stringvergelijkingen in de broncode", () => {
  const violations = findRawStringComparisons(files);
  assert(
    violations.length === 0,
    `Gebruik een constante uit src/constants/:\n${
      describeViolations(violations)
    }`,
  );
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
