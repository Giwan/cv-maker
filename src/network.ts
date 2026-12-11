import { LOOPBACK_HOST } from "./constants/network.ts";

export function loopbackHttpUrl(port: number | string, pathname = ""): string {
  return `http://${LOOPBACK_HOST}:${port}${pathname}`;
}

export function loopbackTcpAddress(port: number | string): string {
  return `tcp:${LOOPBACK_HOST}:${port}`;
}
