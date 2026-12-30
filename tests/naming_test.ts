import { assertEquals } from "./assert.ts";
import { cvFileBaseName, pdfFileName } from "../src/naming.ts";

Deno.test("cv file base name: dashes the full name into the CV prefix", () => {
  assertEquals(cvFileBaseName("Ada Example"), "CV-Ada-Example");
  assertEquals(cvFileBaseName("  Ada   Example  "), "CV-Ada-Example");
});

Deno.test("cv file base name: falls back to CV-Resume without a name", () => {
  assertEquals(cvFileBaseName(""), "CV-Resume");
  assertEquals(cvFileBaseName("   "), "CV-Resume");
  assertEquals(cvFileBaseName(undefined), "CV-Resume");
  assertEquals(cvFileBaseName(null), "CV-Resume");
});

Deno.test("cv file base name: strips characters that are unsafe in file names", () => {
  assertEquals(cvFileBaseName("Ada/Example: jr"), "CV-Ada-Example--jr");
});

Deno.test("cv file base name: the pdf file name appends the extension", () => {
  assertEquals(
    pdfFileName(cvFileBaseName("Ada Example")),
    "CV-Ada-Example.pdf",
  );
  assertEquals(pdfFileName(cvFileBaseName("")), "CV-Resume.pdf");
});
