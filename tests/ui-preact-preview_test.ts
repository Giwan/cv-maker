import type { Element } from "deno-dom";
import { h, render } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  renderInto,
  rootOf,
  stubPdfExportRun,
} from "./preact-harness.ts";
import {
  fixtureConcept,
  resolvedFixtureQuestions,
} from "./char-pdf-fixtures.ts";
import { renderConceptPdf } from "../src/application/render-concept-pdf.ts";
import { loadCvPdf } from "../src/pdf/data.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { UiLocaleContext } from "../src/ui-preact/locale-context.ts";
import { PreviewScreen } from "../src/ui-preact/preview-screen.tsx";
import type { ObjectUrls, PdfRenderPort } from "../src/types/application.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { PreviewServices } from "../src/types/ui/preview.ts";
import type { UiLocale } from "../src/types/ui/locale.ts";

function fakeUrls() {
  const created: string[] = [];
  const revoked: string[] = [];
  const urls: ObjectUrls = {
    create: (bytes, mime) => {
      const url = `blob:preview-${created.length}-${mime}-${bytes.byteLength}`;
      created.push(url);
      return url;
    },
    revoke: (url) => {
      revoked.push(url);
    },
  };
  return { created, revoked, urls };
}

function conceptFixture(
  extraAnswers: Record<string, unknown> = {},
): ConceptFile {
  const now = new Date("2026-02-03T04:05:06.000Z").toISOString();
  return {
    schemaVersion: 1,
    questions: { id: "test", version: 1 },
    answers: { "basics.name": "Giwan", ...extraAnswers },
    ui: { lastStepId: "afronden" },
    meta: { createdAt: now, updatedAt: now, appVersion: "test" },
  };
}

function previewHarness(
  handler: (
    concept: ConceptFile,
  ) => Promise<{ bytes: Uint8Array; pageCount: number }>,
) {
  const renders: ConceptFile[] = [];
  const port: PdfRenderPort = {
    render: (concept) => {
      renders.push(concept);
      return handler(concept);
    },
  };
  const urlHarness = fakeUrls();
  const preview: PreviewServices = { port, urls: urlHarness.urls };
  const backs: number[] = [];
  const doc = createPreactDocument();
  const mount = (concept: ConceptFile, override?: Partial<UiLocale>) => {
    const value: UiLocale = {
      locale: "nl-NL",
      strings: UI_NL_NL,
      setLocale: () => {},
      ...override,
    };
    return renderInto(
      doc,
      h(UiLocaleContext.Provider as never, { value }, [
        h(PreviewScreen as never, {
          concept,
          preview,
          exportRun: stubPdfExportRun(),
          onBack: () => backs.push(1),
        }),
      ]) as never,
    );
  };
  return {
    renders,
    backs,
    preview,
    urlHarness,
    doc,
    mount,
    unmount: () => {
      render(null as never, rootOf(doc) as never);
    },
  };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

const tinyPdf = (pageCount = 1) =>
  Promise.resolve({ bytes: new Uint8Array([37, 80, 68, 70]), pageCount });

Deno.test("preact preview: the loading state shows while the render is in flight", async () => {
  let release: (value: { bytes: Uint8Array; pageCount: number }) => void =
    () => {};
  const pending = new Promise<{ bytes: Uint8Array; pageCount: number }>(
    (resolve) => {
      release = resolve;
    },
  );
  const harness = previewHarness(() => pending);
  const body = harness.mount(conceptFixture());
  await flushEffects();
  const loading = must(body.querySelector(".loading"), "laadmelding");
  assertEquals(loading.getAttribute("role"), "status");
  assertEquals(loading.textContent, "PDF wordt gemaakt…");
  assertEquals(body.querySelector("iframe"), null);
  release({ bytes: new Uint8Array([1]), pageCount: 1 });
  await flushEffects();
});

Deno.test("preact preview: a successful render shows the object url iframe and the single page notice", async () => {
  const harness = previewHarness(() => tinyPdf());
  const body = harness.mount(conceptFixture());
  await flushEffects();
  const frame = must(body.querySelector("iframe.preview-frame"), "frame");
  assertEquals(frame.getAttribute("src"), harness.urlHarness.created[0]);
  assertEquals(
    frame.getAttribute("title"),
    "Voorbeeld van je curriculum vitae",
  );
  assert(harness.urlHarness.created[0].includes("application/pdf"));
  const notice = must(body.querySelector(".notice"), "melding");
  assertEquals(notice.getAttribute("class"), "notice notice--ok");
  assertEquals(notice.getAttribute("role"), "status");
  assert(notice.textContent.includes("Je CV past op één pagina."));
  assertEquals(body.querySelector(".loading"), null);
});

Deno.test("preact preview: a multipage render warns honestly about the length", async () => {
  const harness = previewHarness(() => tinyPdf(3));
  const body = harness.mount(conceptFixture());
  await flushEffects();
  const notice = must(body.querySelector(".notice"), "melding");
  assertEquals(notice.getAttribute("class"), "notice");
  assert(
    notice.textContent.includes(
      "Je CV is 3 pagina's lang. Dat mag, maar één pagina is ideaal.",
    ),
  );
});

Deno.test("preact preview: a failing render shows the error card and a back button", async () => {
  const harness = previewHarness(() => Promise.reject(new Error("kapot")));
  const body = harness.mount(conceptFixture());
  await flushEffects();
  const card = must(body.querySelector(".card--error"), "foutkaart");
  assertEquals(card.getAttribute("role"), "alert");
  assert(card.textContent.includes("PDF maken mislukt: kapot"));
  assertEquals(harness.urlHarness.created, []);
  const back = must(body.querySelector(".actions button"), "terugknop");
  assertEquals(back.textContent, "Terug");
  await clickIn(back);
  assertEquals(harness.backs.length, 1);
});

Deno.test("preact preview: the back action in the ready state reports the intent", async () => {
  const harness = previewHarness(() => tinyPdf());
  const body = harness.mount(conceptFixture());
  await flushEffects();
  const back = must(body.querySelector(".actions button"), "terugknop");
  assertEquals(back.textContent, "Inhoud aanpassen");
  await clickIn(back);
  assertEquals(harness.backs.length, 1);
});

Deno.test("preact preview: unmounting revokes the object url", async () => {
  const harness = previewHarness(() => tinyPdf());
  harness.mount(conceptFixture());
  await flushEffects();
  assertEquals(harness.urlHarness.revoked, []);
  harness.unmount();
  await flushEffects();
  assertEquals(harness.urlHarness.revoked, [harness.urlHarness.created[0]]);
});

Deno.test("preact preview: a new render for a changed concept revokes the previous object url", async () => {
  const harness = previewHarness(() => tinyPdf());
  harness.mount(conceptFixture());
  await flushEffects();
  assertEquals(harness.renders.length, 1);
  harness.mount(conceptFixture({ extra: "nieuw" }));
  await flushEffects();
  assertEquals(harness.renders.length, 2);
  assertEquals(harness.urlHarness.created.length, 2);
  assertEquals(harness.urlHarness.revoked, [harness.urlHarness.created[0]]);
});

Deno.test("preact preview: a render finishing after unmount never creates an object url", async () => {
  let release: (value: { bytes: Uint8Array; pageCount: number }) => void =
    () => {};
  const pending = new Promise<{ bytes: Uint8Array; pageCount: number }>(
    (resolve) => {
      release = resolve;
    },
  );
  const harness = previewHarness(() => pending);
  harness.mount(conceptFixture());
  await flushEffects();
  harness.unmount();
  release({ bytes: new Uint8Array([1]), pageCount: 1 });
  await flushEffects();
  assertEquals(harness.urlHarness.created, []);
  assertEquals(harness.urlHarness.revoked, []);
});

Deno.test("preact preview integration: a draft with answers renders a real decodable PDF through the same render route", async () => {
  const concept = fixtureConcept();
  const port: PdfRenderPort = {
    render: (input) =>
      renderConceptPdf({
        concept: input,
        questions: resolvedFixtureQuestions(),
      }),
  };
  const urlHarness = fakeUrls();
  const preview: PreviewServices = { port, urls: urlHarness.urls };
  const doc = createPreactDocument();
  const body = renderInto(
    doc,
    h(PreviewScreen as never, {
      concept,
      preview,
      exportRun: stubPdfExportRun(),
      onBack: () => {},
    }) as never,
  );
  await flushEffects();
  const frame = must(body.querySelector("iframe.preview-frame"), "frame");
  assertEquals(frame.getAttribute("src"), urlHarness.created[0]);
  const rendered = await renderConceptPdf({
    concept,
    questions: resolvedFixtureQuestions(),
  });
  const { envelope } = await loadCvPdf(rendered.bytes);
  assertEquals(envelope.concept.answers, concept.answers);
  const notice = must(body.querySelector(".notice"), "melding");
  assertEquals(notice.getAttribute("role"), "status");
});

Deno.test("preact preview: a UI locale switch does not regenerate the PDF object URL", async () => {
  const harness = previewHarness(() => tinyPdf());
  const concept = conceptFixture();
  harness.mount(concept);
  await flushEffects();

  harness.mount(concept, { locale: "en-GB", strings: UI_EN_GB });
  await flushEffects();

  assertEquals(harness.renders.length, 1);
  assertEquals(harness.urlHarness.created.length, 1);
  assertEquals(harness.urlHarness.revoked, []);
  harness.unmount();
});
