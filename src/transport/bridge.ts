import { decodeValue, encodeValue } from "./encoding.ts";
import type { BridgeHandler } from "../types/transport.ts";

export function bridgeHandler(handler: BridgeHandler): BridgeHandler {
  return async (...args) => {
    const decoded = args.map(decodeValue);
    return encodeValue(await handler(...decoded));
  };
}
