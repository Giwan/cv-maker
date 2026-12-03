import { assertEquals, assertIncludes } from "./assert.ts";
import {
  dependencyClosure,
  describeViolations,
  findApplicationBoundaryViolations,
  findPdfBoundaryViolations,
  readSourceFiles,
} from "./source-scan.ts";

Deno.test("the current application layer passes the boundary import scan", async () => {
  const violations = findApplicationBoundaryViolations(await readSourceFiles());

  assertEquals(
    violations,
    [],
    `src/application/ imports a UI, DOM or filesystem module:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("the current PDF layer passes the DOM and framework import scan", async () => {
  const violations = findPdfBoundaryViolations(await readSourceFiles());

  assertEquals(
    violations,
    [],
    `src/pdf/ imports a DOM or framework module:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("the application boundary scan reports a transitive filesystem import", () => {
  const violations = findApplicationBoundaryViolations([
    {
      path: "src/application/use.ts",
      text:
        'import { pure } from "../domain/pure.ts";\nexport const result = pure();',
    },
    {
      path: "src/domain/pure.ts",
      text:
        'import { store } from "../store/concept.ts";\nexport const pure = store;',
    },
    {
      path: "src/store/concept.ts",
      text: "export const store = {};",
    },
  ]);

  assertEquals(violations.length, 1);
  assertEquals(violations[0].path, "src/domain/pure.ts");
  assertEquals(violations[0].line, 1);
});

Deno.test("the pdf boundary scan reports dom and framework imports", () => {
  const violations = findPdfBoundaryViolations([
    {
      path: "src/pdf/probe.ts",
      text:
        'import { DOMParser } from "deno-dom";\nexport const parser = DOMParser;',
    },
    {
      path: "src/pdf/other.ts",
      text: 'import { h } from "preact";\nexport const view = h;',
    },
  ]);

  assertEquals(violations.length, 2);
  const imported = violations.map((violation) => violation.text).join("\n");
  assertIncludes(imported, "deno-dom");
  assertIncludes(imported, "preact");
});

Deno.test("the boundary scan recognises a violating multiline import", () => {
  const violations = findApplicationBoundaryViolations([
    {
      path: "src/application/use.ts",
      text:
        'import {\n  store,\n} from "../store/concept.ts";\nexport const result = store;',
    },
    {
      path: "src/store/concept.ts",
      text: "export const store = {};",
    },
  ]);

  assertEquals(violations.length, 1);
  assertEquals(violations[0].line, 3);
});

Deno.test("the dependency closure resolves transitive relative imports", () => {
  const closure = dependencyClosure([
    {
      path: "src/application/use.ts",
      text: 'import { pure } from "../pure.ts";\nexport const result = pure();',
    },
    {
      path: "src/pure.ts",
      text:
        'import { helper } from "./helper.ts";\nexport const pure = helper;',
    },
    { path: "src/helper.ts", text: "export const helper = 1;" },
  ], ["src/application/use.ts"]);

  assertEquals(closure, [
    "src/application/use.ts",
    "src/helper.ts",
    "src/pure.ts",
  ]);
});
