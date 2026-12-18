export function arrayBufferFromBytes(bytes: Uint8Array): ArrayBuffer {
  return new Uint8Array(bytes).buffer;
}

export function blobFromBytes(bytes: Uint8Array, mime: string): Blob {
  return new Blob([arrayBufferFromBytes(bytes)], { type: mime });
}
