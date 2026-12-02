import { assert, assertEquals } from "./assert.ts";
import {
  describeViolations,
  findComments,
  findMisplacedTypes,
  findRawEmptyChecks,
  findRawStringComparisons,
  readSourceFiles,
} from "./source-scan.ts";
import { ANSWER_NO, ANSWER_YES, PRESENT } from "../src/constants/answers.ts";
import { BINDING } from "../src/constants/bindings.ts";
import {
  MIME_JPEG,
  MIME_PDF,
  MIME_PNG,
  PHOTO_MIME_TYPES,
} from "../src/constants/media.ts";
import { MAX_PDF_BYTES } from "../src/constants/pdf.ts";
import {
  OPTION_QUESTION_TYPES,
  QUESTION_TYPE,
  QUESTION_TYPES,
  TRANSFORM,
} from "../src/constants/questions.ts";
import { QID } from "../src/constants/qids.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { SCREEN } from "../src/constants/screens.ts";
import { BYTES_KEY } from "../src/constants/transport.ts";
import {
  DIALOG_KEY,
  PREVIEW_SUBTITLE,
  PREVIEW_TITLE,
  TOAST_KIND,
} from "../src/constants/ui.ts";
import * as questionType from "../src/question-type.ts";
import { readAppScripts, readFieldScripts } from "../src/ui.ts";
import {
  browserConstants,
  renderConstantsScript,
} from "../src/ui-constants.ts";

const files = await readSourceFiles();

const SHARED_CONSTANTS: Record<string, unknown> = {
  QUESTION_TYPE,
  QUESTION_TYPES,
  OPTION_QUESTION_TYPES,
  TRANSFORM,
  SCREEN,
  ANSWER_YES,
  ANSWER_NO,
  PRESENT,
  BINDING,
  QID,
  MIME_JPEG,
  MIME_PNG,
  MIME_PDF,
  MAX_PDF_BYTES,
  PHOTO_MIME_TYPES,
  SCHEMA_VERSION,
  BYTES_KEY,
  PREVIEW_TITLE,
  PREVIEW_SUBTITLE,
  TOAST_KIND,
  DIALOG_KEY,
};

function runServedScript(
  source: string,
  globals: Record<string, unknown> = {},
): Record<string, unknown> {
  new Function("globalThis", source)(globals);
  return globals;
}

const webviewConstants =
  (runServedScript(renderConstantsScript()).cvConstants ??
    {}) as Record<string, unknown>;

const webviewQuestionType = runServedScript(
  await Deno.readTextFile(
    new URL("../src/ui/question-type.js", import.meta.url),
  ),
  { cvConstants: browserConstants() },
).cvQuestionType as Record<string, (type: unknown) => boolean>;

const tsPredicates = Object.keys(questionType).filter((name) =>
  name.startsWith("is")
).sort();

const fieldSandbox: Record<string, unknown> = {
  cvConstants: browserConstants(),
};
runServedScript(
  await Deno.readTextFile(
    new URL("../src/ui/question-type.js", import.meta.url),
  ),
  fieldSandbox,
);
runServedScript(await readFieldScripts(), fieldSandbox);

Deno.test("elk vraagtype heeft een veldbouwer", () => {
  const builders = fieldSandbox.cvFieldBuilders as Record<string, unknown>;
  assertEquals(
    Object.keys(builders).sort(),
    [...QUESTION_TYPES].sort(),
    "Elk vraagtype in src/constants/questions.ts hoort een bouwer in src/ui/fields/ te hebben.",
  );
});

Deno.test("elke vraagtype-predicaat bestaat in Deno én in de webview", () => {
  assertEquals(
    tsPredicates,
    Object.keys(webviewQuestionType).sort(),
    "De predicaatnamen in src/question-type.ts en src/ui/question-type.js wijken af.",
  );
  const ts = questionType as unknown as Record<
    string,
    (type: unknown) => boolean
  >;
  for (const value of Object.values(QUESTION_TYPE)) {
    for (const name of tsPredicates) {
      assertEquals(
        webviewQuestionType[name](value),
        ts[name](value),
        `${name}("${value}") wijkt af tussen Deno en de webview.`,
      );
    }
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

function runAppScript(source: string): Record<string, unknown> {
  const element = {
    replaceChildren: () => {},
    querySelector: () => null,
  };
  const sandbox: Record<string, unknown> = {
    addEventListener: () => {},
    cv: { call: () => new Promise(() => {}) },
    cvDom: {
      ICONS: {},
      svg: () => null,
      h: () => null,
      toast: () => {},
      focusTitle: () => {},
    },
    cvHelpers: {
      isEmpty: () => true,
      hasContent: () => false,
      YEAR_PATTERN: /^\d{4}$/,
      slug: () => "",
      toDateInputValue: () => "",
    },
    cvConstants: browserConstants(),
    cvQuestionType: webviewQuestionType,
    cvFields: {
      createFields: () => ({ renderInput: () => null, cardShell: () => null }),
    },
  };
  const document = { getElementById: () => element };
  new Function("document", "globalThis", source)(document, sandbox);
  return sandbox;
}

Deno.test("de geserveerde app registreert alle schermen", async () => {
  const sandbox = runAppScript(await readAppScripts());
  const screens = sandbox.cvAppScreens as Record<string, unknown>;
  for (
    const name of [
      "renderDone",
      "renderStart",
      "renderShutdown",
      "renderPreview",
      "renderWizard",
      "stepRail",
      "goToStep",
    ]
  ) {
    assert(
      typeof screens?.[name] === "function",
      `Het scherm ${name} wordt niet geregistreerd in src/ui/app/.`,
    );
  }
  assert(
    typeof sandbox.cvApp === "object",
    "core.js hoort globalThis.cvApp te zetten.",
  );
});

Deno.test("de geserveerde webview-constanten komen uit src/constants", () => {
  assertEquals(
    Object.keys(webviewConstants).sort(),
    Object.keys(SHARED_CONSTANTS).sort(),
    "De webview en src/constants hebben niet dezelfde sleutels.",
  );
  for (const [key, value] of Object.entries(SHARED_CONSTANTS)) {
    assertEquals(webviewConstants[key], value, `Constante "${key}" wijkt af.`);
  }
});
