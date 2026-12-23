import { assertEquals, assertIncludes } from "./assert.ts";
import {
  dependencyClosure,
  describeViolations,
  findApplicationBoundaryViolations,
  findDomEventAccessViolations,
  findPdfBoundaryViolations,
  findPdfDrawCallViolations,
  findPresentationBoundaryViolations,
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

Deno.test("the current presentation layer passes the boundary import scan", async () => {
  const violations = findPresentationBoundaryViolations(
    await readSourceFiles(),
  );

  assertEquals(
    violations,
    [],
    `.tsx mag alleen preact en projectmodules importeren:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("the presentation boundary scan reports forbidden imports", () => {
  const violations = findPresentationBoundaryViolations([
    {
      path: "src/ui-preact/probe.tsx",
      text:
        'import { readFileSync } from "node:fs";\nexport const C = () => null;',
    },
    {
      path: "src/ui-preact/probe.tsx",
      text: 'import { env } from "../env.ts";\nexport const C = () => null;',
    },
    {
      path: "src/ui-preact/probe.tsx",
      text:
        'import { useState } from "preact/hooks";\nexport const C = () => null;',
    },
    {
      path: "src/ui-preact/probe.tsx",
      text:
        'import { isPresent } from "../../guards.ts";\nexport const C = () => null;',
    },
  ]);

  assertEquals(violations.length, 2);
});

Deno.test("dom event access stays inside dom-events.ts", async () => {
  const violations = findDomEventAccessViolations(await readSourceFiles());

  assertEquals(
    violations,
    [],
    `Haal event.currentTarget alleen uit in src/ui-preact/dom-events.ts:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("the dom event scan reports currentTarget outside dom-events.ts", () => {
  const violations = findDomEventAccessViolations([
    {
      path: "src/ui-preact/probe.ts",
      text: "export const value = (event) => event.currentTarget.value;",
    },
    {
      path: "src/ui-preact/dom-events.ts",
      text: "export const value = (event) => event.currentTarget.value;",
    },
  ]);

  assertEquals(violations.length, 1);
});

Deno.test("pdf drawing calls stay inside the drawing boundary", async () => {
  const violations = findPdfDrawCallViolations(await readSourceFiles());

  assertEquals(
    violations,
    [],
    `Draw on a PDF page only in src/pdf/draw.ts or src/pdf/photo.ts; return draw specs elsewhere:\n${
      describeViolations(violations)
    }`,
  );
});

Deno.test("the pdf drawing scan reports page draw calls outside the boundary", () => {
  const probe = "ctx.page.drawText(value, { x, y });";
  const violations = findPdfDrawCallViolations([
    { path: "src/pdf/probe.ts", text: probe },
    { path: "src/pdf/draw.ts", text: probe },
    { path: "src/pdf/photo.ts", text: "page.drawImage(image, box);" },
    { path: "src/runtime/browser/canvas.ts", text: "context.drawImage(b);" },
  ]);

  assertEquals(violations.length, 1);
});
