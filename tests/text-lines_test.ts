import { assertEquals } from "./assert.ts";
import {
  appendTextLine,
  contentLines,
  joinLines,
  newlineTerminatedText,
  splitLines,
} from "../src/text-lines.ts";

Deno.test("splitLines and joinLines: round-trip text with newlines", () => {
  const lines = splitLines("one\ntwo\nthree");
  assertEquals(lines, ["one", "two", "three"]);
  assertEquals(joinLines(lines), "one\ntwo\nthree");
});

Deno.test("newlineTerminatedText: appends a trailing newline", () => {
  assertEquals(newlineTerminatedText(["one", "two"]), "one\ntwo\n");
  assertEquals(newlineTerminatedText([]), "\n");
});

Deno.test("contentLines: trims lines and drops empty ones", () => {
  assertEquals(contentLines("  one  \n\n   \ntwo "), ["one", "two"]);
  assertEquals(contentLines(""), []);
});

Deno.test("appendTextLine: appends to content and starts blank text", () => {
  assertEquals(appendTextLine("one", "two"), "one\ntwo");
  assertEquals(appendTextLine("one\n", "two"), "one\ntwo");
  assertEquals(appendTextLine("   ", "two"), "two");
  assertEquals(appendTextLine("", "two"), "two");
});
