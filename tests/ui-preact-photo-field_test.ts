import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  flushPreact,
  focusedInHarness,
  focusIn,
  renderInto,
} from "./preact-harness.ts";
import { PHOTO_MIME_TYPES } from "../src/constants/media.ts";
import { TRASH_ICON_PATH } from "../src/constants/icons.ts";
import { QUESTION_TYPE } from "../src/constants/questions.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { PhotoField } from "../src/ui-preact/fields/photo-field.tsx";
import type { ObjectUrls, PhotoPort } from "../src/types/application.ts";
import type { Question, ResolvedQuestion } from "../src/types/questions.ts";
import { resolvedQuestion } from "./question-fixtures.ts";
import type { PhotoServices } from "../src/types/ui/fields.ts";

function makeQuestion(
  extra: Record<string, unknown> = {},
): ResolvedQuestion {
  return resolvedQuestion({
    qid: "basics.photo",
    type: QUESTION_TYPE.photo,
    label: "Foto",
    ...extra,
  } as Question);
}

interface PhotoHarness {
  port: PhotoPort;
  urls: ObjectUrls;
  calls: { name: string; payload: unknown }[];
  created: string[];
  revoked: string[];
  answers: { qid: string; value: unknown }[];
  visibility: boolean[];
  render: (value: unknown, photoHidden?: boolean) => Element;
  unmount: () => void;
}

interface PhotoHarnessOptions {
  contact?: boolean;
  photoHidden?: boolean;
}

function fakeUrls(): {
  urls: ObjectUrls;
  created: string[];
  revoked: string[];
} {
  const created: string[] = [];
  const revoked: string[] = [];
  return {
    created,
    revoked,
    urls: {
      create: (bytes, mime) => {
        const url = `blob:mock-${created.length}-${mime}-${bytes.byteLength}`;
        created.push(url);
        return url;
      },
      revoke: (url) => {
        revoked.push(url);
      },
    },
  };
}

function photoHarness(
  _initialValue: unknown,
  handler: (name: string, payload: unknown) => Promise<unknown> = () =>
    Promise.resolve(null),
  question: ResolvedQuestion = makeQuestion(),
  options: PhotoHarnessOptions = {},
): PhotoHarness {
  const calls: { name: string; payload: unknown }[] = [];
  const port: PhotoPort = {
    save: (input) => {
      calls.push({ name: "savePhoto", payload: input });
      return handler("savePhoto", input) as Promise<
        { file: string; mime: string }
      >;
    },
    remove: (file) => {
      calls.push({ name: "deletePhoto", payload: file });
      return handler("deletePhoto", file) as Promise<void>;
    },
    read: (file) => {
      calls.push({ name: "loadPhoto", payload: file });
      return handler("loadPhoto", file) as Promise<Uint8Array | null>;
    },
  };
  const urlHarness = fakeUrls();
  const visibility: boolean[] = [];
  const photo: PhotoServices = {
    port,
    urls: urlHarness.urls,
    photoHidden: options.photoHidden,
    onPhotoHiddenChange: (hidden) => visibility.push(hidden),
  };
  const answers: { qid: string; value: unknown }[] = [];
  const doc = createPreactDocument();
  const render = (current: unknown, photoHidden = options.photoHidden) =>
    renderInto(
      doc,
      h(PhotoField as never, {
        question,
        value: current,
        photo: photoHidden === options.photoHidden
          ? photo
          : { ...photo, photoHidden },
        contact: options.contact,
        onAnswer: (qid: string, next: unknown) =>
          answers.push({ qid, value: next }),
      }) as never,
    );
  return {
    port,
    urls: urlHarness.urls,
    calls,
    created: urlHarness.created,
    revoked: urlHarness.revoked,
    answers,
    visibility,
    render,
    unmount: () => render(null as never),
  };
}

function fakeFile(bytes: number[] = [1, 2, 3], type = "image/png") {
  return {
    type,
    size: bytes.length,
    arrayBuffer: () => Promise.resolve(new Uint8Array(bytes).buffer),
  };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  );
  return must(found ?? null, `knop '${text}'`);
}

async function chooseFile(body: Element, file: unknown): Promise<void> {
  const input = must(body.querySelector('input[type="file"]'), "fotoinvoer");
  (input as unknown as { files: unknown[] }).files = [file];
  focusIn(input);
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
}

Deno.test("preact photo field: empty state shows the icon, one choose button and a hidden file input", () => {
  const harness = photoHarness(null);
  const body = harness.render(null);
  assertEquals(body.getAttribute("class"), null);
  const wrapper = must(body.querySelector(".photo"), "fotowrapper");
  assertEquals(wrapper.getAttribute("role"), "group");
  assertEquals(wrapper.getAttribute("aria-labelledby"), "titel-basics-photo");
  assertEquals(wrapper.querySelector(".photo-preview img"), null);
  assert(wrapper.querySelector(".photo-preview svg"));
  const input = must(wrapper.querySelector('input[type="file"]'), "fotoinvoer");
  assertEquals(input.getAttribute("accept"), PHOTO_MIME_TYPES.join(","));
  assertEquals(input.getAttribute("tabindex"), "-1");
  assertEquals(input.getAttribute("aria-hidden"), "true");
  assertEquals(input.getAttribute("class"), "visually-hidden");
  assertEquals(input.getAttribute("id"), "foto-basics-photo");
  const buttons = [...wrapper.querySelectorAll(".photo-actions button")];
  assertEquals(buttons.length, 1);
  assert(buttons[0].textContent.includes("Foto kiezen"));
  assertEquals(buttons[0].getAttribute("id"), "foto-basics-photo-kiezen");
  assertEquals(buttons[0].getAttribute("tabindex"), "0");
});

Deno.test("preact photo field: question accept overrides the default mime list", () => {
  const harness = photoHarness(
    null,
    undefined,
    makeQuestion({ accept: ["image/gif"] }),
  );
  const body = harness.render(null);
  assertEquals(
    body.querySelector('input[type="file"]')?.getAttribute("accept"),
    "image/gif",
  );
});

Deno.test("preact photo field: existing photo loads bytes, renders the object url image and a remove button", async () => {
  const harness = photoHarness(
    null,
    (name) =>
      name === "loadPhoto"
        ? Promise.resolve(new Uint8Array([1, 2, 3]))
        : Promise.resolve(null),
  );
  const body = harness.render({ file: "foto-1.png", mime: "image/png" });
  await flushEffects();
  const img = must(body.querySelector(".photo-preview img"), "voorbeeld");
  assertEquals(img.getAttribute("src"), harness.created[0]);
  assertEquals(img.getAttribute("alt"), "Gekozen foto");
  const buttons = [...body.querySelectorAll(".photo-actions button")];
  assertEquals(buttons.length, 2);
  assert(buttons[1].textContent.includes("Verwijderen"));
  assertEquals(
    buttons[1].querySelector("svg path")?.getAttribute("d"),
    TRASH_ICON_PATH,
  );
});

Deno.test("preact photo field: Contact hide and show preserve the upload and preview URL", async () => {
  const value = { file: "foto-1.png", mime: "image/png" };
  const harness = photoHarness(
    null,
    (name) =>
      name === "loadPhoto"
        ? Promise.resolve(new Uint8Array([1, 2, 3]))
        : Promise.resolve(null),
    makeQuestion({
      label: "Foto (optioneel)",
      help: "Wordt in de kop van je cv getoond.",
    }),
    { contact: true, photoHidden: false },
  );
  let body = harness.render(value);
  await flushEffects();
  assert(body.textContent.includes("Foto (optioneel)"));
  assert(body.textContent.includes("Wordt in de kop van je CV getoond."));
  assertEquals(body.querySelectorAll(".photo-actions button").length, 1);
  const hide = buttonWithText(body, UI_NL_NL.photo.hideLabel);
  assertEquals(hide.getAttribute("aria-pressed"), null);
  const created = harness.created.length;

  await clickIn(hide);
  body = harness.render(value, true);
  await flushEffects();
  const show = buttonWithText(body, UI_NL_NL.photo.showLabel);
  assertEquals(show.getAttribute("aria-pressed"), null);
  await clickIn(show);
  body = harness.render(value, false);
  await flushEffects();

  assertEquals(harness.visibility, [true, false]);
  assertEquals(harness.answers, []);
  assertEquals(
    harness.calls.filter((call) => call.name === "deletePhoto"),
    [],
  );
  assertEquals(harness.created.length, created);
  assertEquals(harness.revoked, []);
});

Deno.test("preact photo field: an empty Contact card offers only photo choice", () => {
  const harness = photoHarness(
    null,
    undefined,
    makeQuestion({ label: "Foto (optioneel)" }),
    { contact: true },
  );
  const body = harness.render(null);
  const buttons = [...body.querySelectorAll(".photo-actions button")];

  assertEquals(buttons.length, 1);
  assert(buttons[0].textContent.includes(UI_NL_NL.photo.chooseLabel));
});

Deno.test("preact photo field: choosing a file saves bytes and reports file and mime", async () => {
  const harness = photoHarness(
    null,
    (name) =>
      name === "savePhoto"
        ? Promise.resolve({ file: "foto-9.png", mime: "image/png" })
        : Promise.resolve(null),
  );
  const body = harness.render(null);
  await chooseFile(body, fakeFile());
  const save = must(
    harness.calls.find((call) => call.name === "savePhoto") as never as Element,
    "savePhoto-aanroep",
  ) as never as { payload: { bytes: Uint8Array; mime: string } };
  assertEquals([...save.payload.bytes], [1, 2, 3]);
  assertEquals(save.payload.mime, "image/png");
  assertEquals(harness.answers, [
    { qid: "basics.photo", value: { file: "foto-9.png", mime: "image/png" } },
  ]);
});

Deno.test("preact photo field: replacing a photo deletes the previous file after saving", async () => {
  const harness = photoHarness(null, (name) => {
    if (name === "savePhoto") {
      return Promise.resolve({ file: "nieuw.png", mime: "image/png" });
    }
    if (name === "loadPhoto") return Promise.resolve(new Uint8Array([9]));
    return Promise.resolve(null);
  });
  const body = harness.render({ file: "oud.png", mime: "image/png" });
  await flushEffects();
  await chooseFile(body, fakeFile());
  const removal = harness.calls.find((call) => call.name === "deletePhoto");
  assertEquals(removal?.payload, "oud.png");
  const order = harness.calls.map((call) => call.name);
  assert(order.indexOf("savePhoto") < order.indexOf("deletePhoto"));
});

Deno.test("preact photo field: replacing a photo revokes the previous object url", async () => {
  const harness = photoHarness(null, (name) => {
    if (name === "savePhoto") {
      return Promise.resolve({ file: "nieuw.png", mime: "image/png" });
    }
    if (name === "loadPhoto") return Promise.resolve(new Uint8Array([9]));
    return Promise.resolve(null);
  });
  const body = harness.render({ file: "oud.png", mime: "image/png" });
  await flushEffects();
  assertEquals(harness.created.length, 1);
  await chooseFile(body, fakeFile());
  harness.render({ file: "nieuw.png", mime: "image/png" });
  await flushEffects();
  assertEquals(harness.revoked, [harness.created[0]]);
  assertEquals(harness.created.length, 2);
});

Deno.test("preact photo field: choosing without a file does nothing", async () => {
  const harness = photoHarness(null);
  const body = harness.render(null);
  const input = must(body.querySelector('input[type="file"]'), "fotoinvoer");
  (input as unknown as { files: unknown[] }).files = [];
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await flushEffects();
  assertEquals(harness.calls, []);
  assertEquals(harness.answers, []);
});

Deno.test("preact photo field: a wrong mime type shows the validation error without saving", async () => {
  const harness = photoHarness(null);
  const body = harness.render(null);
  await chooseFile(body, fakeFile([1], "image/gif"));
  assertEquals(harness.calls, []);
  assertEquals(harness.answers, []);
  const error = must(body.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(
    error.textContent,
    "Alleen JPEG- of PNG-foto's zijn toegestaan.",
  );
  assert(
    focusedInHarness() ===
      must(body.querySelector("#foto-basics-photo-kiezen"), "kiesknop"),
  );
});

Deno.test("preact photo field: an oversize file shows the validation error without saving", async () => {
  const harness = photoHarness(null);
  const body = harness.render(null);
  const big = new Array(5_000_001).fill(1);
  await chooseFile(body, fakeFile(big, "image/png"));
  assertEquals(
    harness.calls.filter((call) => call.name === "savePhoto"),
    [],
  );
  const error = must(body.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(error.textContent, "De foto is groter dan 5 MB.");
});

Deno.test("preact photo field: save failure shows an honest error and keeps the old value", async () => {
  const harness = photoHarness(
    null,
    () => Promise.reject(new Error("schijf vol")),
  );
  const body = harness.render(null);
  await chooseFile(body, fakeFile());
  assertEquals(harness.answers, []);
  const error = must(body.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(error.textContent, "Foto opslaan mislukt: schijf vol");
});

Deno.test("preact photo field: remove click deletes the file and clears the answer", async () => {
  const harness = photoHarness(
    null,
    (name) =>
      name === "loadPhoto"
        ? Promise.resolve(new Uint8Array([1]))
        : Promise.resolve(null),
  );
  const body = harness.render({ file: "oud.png", mime: "image/png" });
  await flushEffects();
  const remove = must(
    [...body.querySelectorAll(".photo-actions button")][1],
    "verwijderknop",
  );
  await clickIn(remove);
  await flushEffects();
  assertEquals(harness.answers, [{ qid: "basics.photo", value: null }]);
  assertEquals(
    harness.calls.map((call) => call.name).filter((name) =>
      name === "deletePhoto"
    ),
    ["deletePhoto"],
  );
});

Deno.test("preact photo field: remove revokes the object url", async () => {
  const harness = photoHarness(
    null,
    (name) =>
      name === "loadPhoto"
        ? Promise.resolve(new Uint8Array([1]))
        : Promise.resolve(null),
  );
  const body = harness.render({ file: "oud.png", mime: "image/png" });
  await flushEffects();
  const remove = must(
    [...body.querySelectorAll(".photo-actions button")][1],
    "verwijderknop",
  );
  await clickIn(remove);
  await flushEffects();
  harness.render(null);
  await flushEffects();
  assertEquals(harness.revoked, [harness.created[0]]);
});

Deno.test("preact photo field defect fix: a failing delete during remove keeps the answer and surfaces the failure", async () => {
  const harness = photoHarness(null, (name) => {
    if (name === "deletePhoto") return Promise.reject(new Error("weg is weg"));
    if (name === "loadPhoto") return Promise.resolve(new Uint8Array([1]));
    return Promise.resolve(null);
  });
  const body = harness.render({ file: "oud.png", mime: "image/png" });
  await flushEffects();
  const remove = must(
    [...body.querySelectorAll(".photo-actions button")][1],
    "verwijderknop",
  );
  await clickIn(remove);
  await flushEffects();
  assertEquals(harness.answers, []);
  const error = must(body.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(error.textContent, "Foto verwijderen mislukt.");
});

Deno.test("preact photo field defect fix: a missing photo file surfaces an honest load error", async () => {
  const harness = photoHarness(null, () => Promise.resolve(null));
  const body = harness.render({ file: "weg.png", mime: "image/png" });
  await flushEffects();
  assertEquals(body.querySelector(".photo-preview img"), null);
  const error = must(body.querySelector('[role="alert"]'), "foutmelding");
  assertEquals(
    error.textContent,
    "De opgeslagen foto kon niet worden geladen.",
  );
});

Deno.test("preact photo field: a successful external photo change clears an earlier load error", async () => {
  const harness = photoHarness(null, (name, payload) => {
    if (name !== "loadPhoto") return Promise.resolve(null);
    return payload === "weg.png"
      ? Promise.resolve(null)
      : Promise.resolve(new Uint8Array([1]));
  });
  let body = harness.render({ file: "weg.png", mime: "image/png" });
  await flushEffects();
  assert(must(body.querySelector('[role="alert"]'), "foutmelding"));

  body = harness.render({ file: "goed.png", mime: "image/png" });
  await flushEffects();

  assert(body.querySelector(".photo-preview img"));
  assertEquals(body.querySelector('[role="alert"]') === null, true);
});

Deno.test("preact photo field: unmounting revokes the object url", async () => {
  const harness = photoHarness(
    null,
    (name) =>
      name === "loadPhoto"
        ? Promise.resolve(new Uint8Array([1]))
        : Promise.resolve(null),
  );
  harness.render({ file: "oud.png", mime: "image/png" });
  await flushEffects();
  assertEquals(harness.revoked, []);
  harness.unmount();
  await flushEffects();
  assertEquals(harness.revoked, [harness.created[0]]);
});

Deno.test("preact photo field: focus returns to the choose trigger after choosing", async () => {
  const harness = photoHarness(
    null,
    (name) =>
      name === "savePhoto"
        ? Promise.resolve({ file: "foto-9.png", mime: "image/png" })
        : Promise.resolve(null),
  );
  const body = harness.render(null);
  await chooseFile(body, fakeFile());
  await flushPreact();
  assertEquals(
    focusedInHarness()?.getAttribute("id"),
    "foto-basics-photo-kiezen",
  );
});
