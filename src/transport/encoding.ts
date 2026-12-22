import { codedError } from "../coded-error.ts";
import { UI_ERROR } from "../constants/errors.ts";
import {
  BYTES_KEY,
  LITERAL_KEY,
  TRANSPORT_KEYS,
} from "../constants/transport.ts";
import { isPresent, isRecord, isString } from "../guards.ts";

function isBytes(value: unknown): value is Uint8Array {
  return value instanceof Uint8Array;
}

function hasSingleKey(record: Record<string, unknown>, key: string): boolean {
  const keys = Object.keys(record);
  return keys.length === 1 && keys[0] === key;
}

function hasTransportKey(record: Record<string, unknown>): boolean {
  const keys = Object.keys(record);
  return TRANSPORT_KEYS.some((key) => keys.includes(key));
}

function encodeRecord(
  record: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(record)) {
    result[key] = encodeValue(item);
  }
  return result;
}

function decodeRecord(
  record: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(record)) {
    result[key] = decodeValue(item);
  }
  return result;
}

function literalRecord(
  record: Record<string, unknown>,
): Record<string, unknown> | null {
  const literal = record[LITERAL_KEY];
  return hasSingleKey(record, LITERAL_KEY) && isRecord(literal)
    ? literal
    : null;
}

function bytesBase64(record: Record<string, unknown>): string | null {
  const encoded = record[BYTES_KEY];
  return hasSingleKey(record, BYTES_KEY) && isString(encoded) ? encoded : null;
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
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    throw codedError(UI_ERROR.invalidTransportData);
  }
}

export function encodeValue(value: unknown): unknown {
  if (isBytes(value)) return { [BYTES_KEY]: toBase64(value) };
  if (Array.isArray(value)) return value.map(encodeValue);
  if (isRecord(value)) {
    const encoded = encodeRecord(value);
    return hasTransportKey(value) ? { [LITERAL_KEY]: encoded } : encoded;
  }
  return value;
}

export function decodeValue(value: unknown): unknown {
  if (isBytes(value)) return value;
  if (Array.isArray(value)) return value.map(decodeValue);
  if (isRecord(value)) {
    const literal = literalRecord(value);
    if (isPresent(literal)) return decodeRecord(literal);
    const encoded = bytesBase64(value);
    if (isPresent(encoded)) return fromBase64(encoded);
    return decodeRecord(value);
  }
  return value;
}
