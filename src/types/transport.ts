export type BridgeHandler = (...args: unknown[]) => unknown;

export interface WebviewCodec {
  encode(value: unknown): unknown;
  decode(value: unknown): unknown;
}
