export async function readContentStreams(bytes: Uint8Array): Promise<string[]> {
  const streams: string[] = [];
  for (const raw of findStreams(bytes)) {
    const text = await inflate(raw);
    if (text !== null && isPrintableAscii(text)) streams.push(text);
  }
  return streams;
}

function isPrintableAscii(text: string): boolean {
  return [...text].every((character) => {
    const code = character.charCodeAt(0);
    return code === 0x0a || code === 0x0d || (code >= 0x20 && code <= 0x7e);
  });
}

function findStreams(bytes: Uint8Array): Uint8Array[] {
  const latin = new TextDecoder("latin1").decode(bytes);
  const streams: Uint8Array[] = [];
  let cursor = 0;

  while (true) {
    const start = findStreamStart(latin, cursor);
    if (start < 0) break;
    const end = latin.indexOf("\nendstream", start);
    if (end < 0) break;
    streams.push(bytes.slice(start + STREAM_KEYWORD.length, end));
    cursor = end + ENDSTREAM_KEYWORD.length;
  }

  return streams;
}

const STREAM_KEYWORD = "stream\n";
const ENDSTREAM_KEYWORD = "endstream";

function findStreamStart(latin: string, from: number): number {
  let cursor = from;
  while (true) {
    const found = latin.indexOf(STREAM_KEYWORD, cursor);
    if (found < 0) return -1;
    const before = latin.slice(Math.max(0, found - 3), found);
    if (before !== "end") return found;
    cursor = found + STREAM_KEYWORD.length;
  }
}

async function inflate(raw: Uint8Array): Promise<string | null> {
  try {
    const stream = new Blob([toArrayBuffer(raw)]).stream().pipeThrough(
      new DecompressionStream("deflate"),
    );
    return await new Response(stream).text();
  } catch {
    return null;
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}
