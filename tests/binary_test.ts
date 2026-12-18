import { assertEquals } from "./assert.ts";
import { arrayBufferFromBytes, blobFromBytes } from "../src/binary.ts";

Deno.test("blobFromBytes creates a typed blob without sharing the source bytes", async () => {
  const source = new Uint8Array([1, 2, 3]);
  const blob = blobFromBytes(source, "application/octet-stream");
  source[0] = 9;

  assertEquals(blob.type, "application/octet-stream");
  assertEquals(blob.size, 3);
  assertEquals([...new Uint8Array(await blob.arrayBuffer())], [1, 2, 3]);
});

Deno.test("arrayBufferFromBytes copies the source bytes into an independent buffer", () => {
  const source = new Uint8Array([4, 5]);
  const buffer = arrayBufferFromBytes(source);
  source[0] = 9;

  assertEquals(buffer.byteLength, 2);
  assertEquals([...new Uint8Array(buffer)], [4, 5]);
});
