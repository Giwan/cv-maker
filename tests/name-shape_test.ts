import { assertEquals } from "./assert.ts";
import {
  composeFullName,
  sameNameParts,
  splitFullName,
} from "../src/ui-preact/fields/name-shape.ts";

Deno.test("name shape: the first space separates first and remaining name parts", () => {
  assertEquals(splitFullName("Ada King Lovelace"), {
    first: "Ada",
    last: "King Lovelace",
  });
});

Deno.test("name shape: single and empty names remain lossless", () => {
  assertEquals(splitFullName("Prince"), { first: "Prince", last: "" });
  assertEquals(splitFullName("   "), { first: "", last: "" });
  assertEquals(composeFullName(splitFullName("Prince")), "Prince");
});

Deno.test("name shape: composition trims parts and never leaves whitespace answers", () => {
  assertEquals(
    composeFullName({ first: "  Ada  ", last: "  King Lovelace  " }),
    "Ada King Lovelace",
  );
  assertEquals(composeFullName({ first: "", last: "" }), "");
  assertEquals(composeFullName({ first: "   ", last: "  " }), "");
});

Deno.test("name shape: part equality compares both values", () => {
  assertEquals(
    sameNameParts(
      { first: "Ada", last: "Lovelace" },
      { first: "Ada", last: "Lovelace" },
    ),
    true,
  );
  assertEquals(
    sameNameParts(
      { first: "Ada", last: "Lovelace" },
      { first: "Ada", last: "King" },
    ),
    false,
  );
});
