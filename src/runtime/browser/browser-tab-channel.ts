import {
  BROWSER_TAB_CHANNEL_NAME,
  BROWSER_TAB_MESSAGE,
} from "../../constants/browser-tabs.ts";
import { isPresent } from "../../guards.ts";
import type {
  BrowserBroadcastChannelConstructor,
  BrowserTabChannelPort,
  BrowserTabMessage,
  BrowserTabMessageListener,
} from "../../types/browser-tabs.ts";

function broadcastChannelConstructor():
  | BrowserBroadcastChannelConstructor
  | null {
  const candidate = (globalThis as {
    BroadcastChannel?: BrowserBroadcastChannelConstructor;
  }).BroadcastChannel;
  return isPresent(candidate) ? candidate : null;
}

function isTabMessage(value: unknown): value is BrowserTabMessage {
  if (typeof value !== "object" || !isPresent(value)) return false;
  const candidate = value as BrowserTabMessage;
  return Object.values(BROWSER_TAB_MESSAGE).includes(candidate.type) &&
    typeof candidate.sessionId === "string";
}

export function createBrowserTabChannel(): BrowserTabChannelPort | null {
  const Channel = broadcastChannelConstructor();
  if (!isPresent(Channel)) return null;
  const channel = new Channel(BROWSER_TAB_CHANNEL_NAME);
  return {
    postMessage: (message: BrowserTabMessage) => channel.postMessage(message),
    setListener: (listener: BrowserTabMessageListener | null) => {
      channel.onmessage = isPresent(listener)
        ? (event) => {
          if (isTabMessage(event.data)) listener(event.data);
        }
        : null;
    },
    close: () => channel.close(),
  };
}
