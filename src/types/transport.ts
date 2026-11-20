/**
 * Het contract tussen de webview en de Deno-kant.
 *
 * De webview-bridge vervoert JSON, dus hij kan geen `Uint8Array` doorgeven.
 * Beide transports (bindings en HTTP) spreken daarom dezelfde `__bytes`-vorm.
 */

/** Handler zoals de webview-bridge hem aanroept: losse, ongetypeerde waarden. */
export type BridgeHandler = (...args: unknown[]) => unknown;

/**
 * Het codec-object dat `src/ui/transport.js` op `globalThis.cv` zet. De webview
 * en de Deno-kant gebruiken dezelfde `__bytes`-vorm.
 */
export interface WebviewCodec {
  encode(value: unknown): unknown;
  decode(value: unknown): unknown;
}
