import { PDFDocument } from "pdf-lib";
import { assert, assertEquals } from "./assert.ts";
import { readContentStreams } from "./pdf-content.ts";
import { parseTextPositions } from "./pdf-shapes.ts";
import { renderPdf } from "../src/pdf.ts";
import { DUTCH_LOCALE } from "../src/constants/locale.ts";
import { hasContent } from "../src/guards.ts";
import type { Resume } from "../src/types/resume.ts";

function operatorOf(line: string): string {
  return line.split(" ").pop() ?? "";
}

function operatorsOf(stream: string): string[] {
  return stream.split("\n").map((line) => line.trim()).filter(hasContent);
}

function countOperator(lines: string[], operator: string): number {
  return lines.filter((line) => operatorOf(line) === operator).length;
}

async function positionsByPage(bytes: Uint8Array) {
  const streams = await readContentStreams(bytes);
  return streams
    .map(parseTextPositions)
    .filter((positions) => positions.size > 0);
}

function hasKeyWithPrefix(
  positions: Map<string, { x: number; y: number }>,
  prefix: string,
): boolean {
  return [...positions.keys()].some((key) => key.startsWith(prefix));
}

function fixtureJobs(count: number): Array<Record<string, unknown>> {
  return Array.from({ length: count }, (_, index) => ({
    position: "Fixture role",
    name: `Fixture Corp ${index + 1}`,
    startDate: "2020-01",
    highlights: ["Did fixture work"],
  }));
}

function assertSectionsMissing(
  positions: Map<string, { x: number; y: number }>,
): void {
  for (
    const heading of [
      "CONTACT",
      "PROFIEL",
      "WERKERVARING",
      "OPLEIDING",
      "VAARDIGHEDEN",
      "TALEN",
      "CERTIFICATEN",
    ]
  ) {
    assert(!positions.has(heading), `${heading} hoort niet getekend te worden`);
  }
}

Deno.test("a resume without a name uses curriculum vitae as fallback and draws no optional sections", async () => {
  const rendered = await renderPdf({ resume: { basics: {} } });
  const [positions] = await positionsByPage(rendered.bytes);

  assertEquals(rendered.pageCount, 1);
  assertEquals([...positions.keys()], ["CURRICULUM VITAE"]);
  assertSectionsMissing(positions);
});

Deno.test("pdf metadata uses the expanded document type without duplication", async () => {
  const named = await PDFDocument.load(
    (await renderPdf({ resume: { basics: { name: "Ada Example" } } })).bytes,
  );
  const unnamed = await PDFDocument.load(
    (await renderPdf({ resume: { basics: {} } })).bytes,
  );

  assertEquals(named.getTitle(), "Curriculum vitae - Ada Example");
  assertEquals(unnamed.getTitle(), "Curriculum vitae");
});

Deno.test("empty strings and empty sections are omitted from the rendered PDF", async () => {
  const resume: Resume = {
    basics: {
      name: "Empty Example",
      summary: "",
      phone: "",
      email: "",
    },
    work: [],
    education: [],
    skills: [],
    languages: [],
    certificates: [],
  };
  const rendered = await renderPdf({ resume });
  const [positions] = await positionsByPage(rendered.bytes);

  assertEquals(rendered.pageCount, 1);
  assert(
    positions.has("EMPTY EXAMPLE"),
    "de naam hoort wel getekend te worden",
  );
  assertSectionsMissing(positions);
});

Deno.test("rendering without a photo emits no clipping path or image draw operator", async () => {
  const rendered = await renderPdf({
    resume: { basics: { name: "No Photo Example" } },
  });
  const [stream] = await readContentStreams(rendered.bytes);
  const operators = operatorsOf(stream ?? "");

  assertEquals(countOperator(operators, "W"), 0);
  assertEquals(countOperator(operators, "Do"), 0);
});

Deno.test("pdf licence details are primary and the legacy yes answer remains a fallback", async () => {
  const detailed = await renderPdf({
    resume: {
      basics: {
        name: "Licence Example",
        custom: {
          driversLicense: "Nee",
          driversLicenseDetails: "B - Netherlands",
        },
      },
    },
    locale: DUTCH_LOCALE,
  });
  const [detailedPositions] = await positionsByPage(detailed.bytes);
  assert(detailedPositions.has("Rijbewijs: B - Netherlands"));

  const legacy = await renderPdf({
    resume: {
      basics: {
        name: "Legacy Licence Example",
        custom: { driversLicense: "Ja" },
      },
    },
    locale: DUTCH_LOCALE,
  });
  const [legacyPositions] = await positionsByPage(legacy.bytes);
  assert(legacyPositions.has("Rijbewijs"));
});

Deno.test("a current work period is rendered with heden", async () => {
  const rendered = await renderPdf({
    resume: {
      basics: { name: "Period Example" },
      work: [{ name: "Fixture Labs", startDate: "2021-03" }],
    },
    locale: DUTCH_LOCALE,
  });
  const [positions] = await positionsByPage(rendered.bytes);

  assert(positions.has("2021-03 – heden"), "de lopende periode ontbreekt");
});

Deno.test("a very long summary stays on one page and continues below the page edge", async () => {
  const summary = Array.from(
    { length: 800 },
    (_, index) => `w${index}`,
  ).join(" ");
  const rendered = await renderPdf({
    resume: {
      basics: { name: "Long Summary", summary },
    },
  });
  const [positions] = await positionsByPage(rendered.bytes);
  const lowestY = Math.min(
    ...[...positions.values()].map((position) => position.y),
  );

  assertEquals(rendered.pageCount, 1);
  assert(lowestY < 0, `verwacht tekst onder de paginarand, vond ${lowestY}`);
});

Deno.test("ordinary work overflow moves later entries to a continuation page", async () => {
  const rendered = await renderPdf({
    resume: {
      basics: { name: "Work Overflow" },
      work: fixtureJobs(12),
    },
  });
  const pages = await positionsByPage(rendered.bytes);

  assertEquals(rendered.pageCount, 2);
  assert(
    pages[0].has("Fixture Corp 9"),
    "de eerste pagina mist een vroeg item",
  );
  assert(
    !pages[0].has("Fixture Corp 10"),
    "item tien hoort niet op pagina een",
  );
  assert(pages[1].has("Fixture Corp 10"), "item tien mist op pagina twee");
  assert(pages[1].has("Fixture Corp 12"), "item twaalf mist op pagina twee");
});

Deno.test("when both columns overflow the left continuation pages are allocated before right overflow", async () => {
  const skills = Array.from({ length: 40 }, (_, index) => ({
    name: `Skill ${index + 1}`,
  }));
  const rendered = await renderPdf({
    resume: {
      basics: { name: "Column Overflow", phone: "555-0100" },
      skills,
      work: fixtureJobs(12),
    },
  });
  const pages = await positionsByPage(rendered.bytes);

  assertEquals(rendered.pageCount, 3);
  assert(pages[0].has("Skill 1"), "pagina een mist het eerste zijbalkitem");
  assert(pages[0].has("Fixture Corp 1"), "pagina een mist het eerste werkitem");
  assert(pages[1].has("Skill 40"), "pagina twee mist het zijbalkvervolg");
  assert(
    !hasKeyWithPrefix(pages[1], "Fixture Corp"),
    "pagina twee bevat onverwacht werkvervolg",
  );
  assert(pages[2].has("Fixture Corp 10"), "pagina drie mist het werkvervolg");
});
