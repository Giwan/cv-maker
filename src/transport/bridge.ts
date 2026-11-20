import { decodeValue, encodeValue } from "./encoding.ts";
import type { BridgeHandler } from "../types/transport.ts";

/**
 * Maakt van een handler een bridge-handler.
 *
 * De webview-bridge vervoert JSON en kan dus geen `Uint8Array` doorgeven. Het
 * bindings-pad gebruikt daarom dezelfde `__bytes`-codering als het HTTP-pad:
 * argumenten komen gedecodeerd binnen, het resultaat gaat gecodeerd terug.
 */
export function bridgeHandler(handler: BridgeHandler): BridgeHandler {
  return async (...args) => {
    const decoded = args.map(decodeValue);
    return encodeValue(await handler(...decoded));
  };
}
