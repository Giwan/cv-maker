import { assert, assertEquals } from "./assert.ts";
import { bridgeHandler } from "../src/transport/bridge.ts";
import { decodeValue, encodeValue } from "../src/transport/encoding.ts";
import { deletePhoto, savePhoto } from "../src/store/photos.ts";
import { photoPath } from "../src/paths.ts";
import type { WebviewCodec } from "../src/types/transport.ts";
import "../src/ui/transport.js";

/** Simuleert de webview-bridge: alles gaat door JSON heen. */
function overTheWire(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

/** De encoder die in de webview draait (`src/ui/transport.js`). */
const webview = (globalThis as unknown as { cv: WebviewCodec }).cv;

Deno.test("bridgeHandler herstelt een Uint8Array-argument na JSON", async () => {
  let ontvangen: unknown = null;
  const handler = bridgeHandler((input: unknown) => {
    ontvangen = input;
    return { ok: true };
  });

  // Precies de keten van de webview: encode → JSON → bridge → decode.
  const wire = overTheWire(
    webview.encode({ bytes: new Uint8Array([1, 2, 3]) }),
  );
  await handler(wire);

  const bytes = (ontvangen as { bytes: unknown }).bytes;
  assert(bytes instanceof Uint8Array, "bytes moet weer een Uint8Array zijn");
  assertEquals([...(bytes as Uint8Array)], [1, 2, 3]);
});

Deno.test("bridgeHandler codeert een Uint8Array-resultaat voor JSON", async () => {
  const handler = bridgeHandler(() => new Uint8Array([9, 8, 7]));
  const wire = overTheWire(await handler());

  const bytes = webview.decode(wire);
  assert(bytes instanceof Uint8Array, "webview moet weer een Uint8Array zien");
  assertEquals([...(bytes as Uint8Array)], [9, 8, 7]);
});

Deno.test("savePhoto over de bridge schrijft de echte bytes", async () => {
  const datamap = await Deno.makeTempDir({ prefix: "cv-bridge-" });
  const vorige = Deno.env.get("CV_MAKER_DATA_DIR");
  Deno.env.set("CV_MAKER_DATA_DIR", datamap);
  try {
    const handler = bridgeHandler((input: unknown) => {
      const { bytes, mime } = input as { bytes: Uint8Array; mime: string };
      return savePhoto(bytes, mime);
    });

    // Precies de keten van de webview: encode → JSON → bridge → decode.
    const wire = overTheWire(
      webview.encode({
        bytes: new Uint8Array([137, 80, 78, 71]),
        mime: "image/png",
      }),
    );
    const result = await handler(wire) as { file: string; mime: string };

    const geschreven = await Deno.readFile(photoPath(result.file));
    assertEquals([...geschreven], [137, 80, 78, 71]);
    assertEquals(result.mime, "image/png");
    await deletePhoto(result.file);
  } finally {
    if (vorige === undefined) Deno.env.delete("CV_MAKER_DATA_DIR");
    else Deno.env.set("CV_MAKER_DATA_DIR", vorige);
    await Deno.remove(datamap, { recursive: true });
  }
});

Deno.test("beide encoders geven dezelfde __bytes-vorm", () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 255]);
  const nested = { foto: { bytes, mime: "image/png" }, lijst: [bytes] };

  assertEquals(webview.encode(nested), encodeValue(nested));
  assertEquals(
    webview.decode(encodeValue(nested)),
    decodeValue(encodeValue(nested)),
  );
});
