import { BYTES_KEY } from "../constants/transport.ts";
import { isRecord } from "../guards.ts";

function isBytes(value: unknown): value is Uint8Array {
  return value instanceof Uint8Array;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function encodeValue(value: unknown): unknown {
  if (isBytes(value)) return { [BYTES_KEY]: toBase64(value) };
  if (Array.isArray(value)) return value.map(encodeValue);
  if (isRecord(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = encodeValue(item);
    }
    return result;
  }
  return value;
}

export function decodeValue(value: unknown): unknown {
  if (isBytes(value)) return value;
  if (Array.isArray(value)) return value.map(decodeValue);
  if (isRecord(value)) {
    const record = value as Record<string, unknown>;
    if (typeof record[BYTES_KEY] === "string") {
      return fromBase64(record[BYTES_KEY] as string);
    }
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(record)) {
      result[key] = decodeValue(item);
    }
    return result;
  }
  return value;
}
